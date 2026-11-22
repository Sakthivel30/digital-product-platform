using System.Net;
using System.Net.Http.Json;
using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;

namespace DigitalProductPlatform.Tests;

public class PaymentTests : ApiTestBase
{
    [Fact]
    public async Task SubmitPayment_CreatesPendingPaymentUsingOrderAmount()
    {
        var context = await CreatePendingPurchaseAsync(price: 199m);

        Assert.Equal("Pending", context.Payment.Status);
        Assert.Equal(199m, context.Payment.Amount);
        Assert.Equal(context.Order.Id, context.Payment.OrderId);
        Assert.Equal(context.Order.OrderNumber, context.Payment.OrderNumber);
        Assert.False(string.IsNullOrWhiteSpace(context.Payment.UPITransactionId));
        Assert.True(context.Payment.CustomerConfirmedPayment);
        Assert.NotNull(context.Payment.CustomerConfirmedAt);
        Assert.Equal("9876543210", context.Payment.CustomerPhone);
    }

    [Fact]
    public async Task SubmitPayment_WithoutCustomerConfirmation_ReturnsBadRequest()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);
        var customerToken = await RegisterCustomerAsync();
        var order = await CreateOrderAsync(customerToken, product.Id);

        var response = await SendAsync(HttpMethod.Post, "/api/payments/submit", customerToken, new
        {
            orderId = order.Id,
            upiTransactionId = NewTransactionId(),
            customerPhone = "9876543210"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task SubmitPayment_WithoutPhoneNumber_ReturnsBadRequest()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);
        var customerToken = await RegisterCustomerAsync();
        var order = await CreateOrderAsync(customerToken, product.Id);

        var response = await SendAsync(HttpMethod.Post, "/api/payments/submit", customerToken, new
        {
            orderId = order.Id,
            upiTransactionId = NewTransactionId(),
            customerConfirmedPayment = true
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task SubmitPayment_WithInvalidTransactionId_ReturnsBadRequest()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);
        var customerToken = await RegisterCustomerAsync();
        var order = await CreateOrderAsync(customerToken, product.Id);

        var response = await SendAsync(HttpMethod.Post, "/api/payments/submit", customerToken, new
        {
            orderId = order.Id,
            upiTransactionId = "abc",
            customerConfirmedPayment = true,
            customerPhone = "9876543210"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task DuplicateTransactionId_IsRejected()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);

        var firstToken = await RegisterCustomerAsync();
        var firstOrder = await CreateOrderAsync(firstToken, product.Id);
        var transactionId = NewTransactionId();
        await SubmitPaymentAsync(firstToken, firstOrder.Id, transactionId);

        var secondToken = await RegisterCustomerAsync();
        var secondOrder = await CreateOrderAsync(secondToken, product.Id);
        var response = await SendAsync(HttpMethod.Post, "/api/payments/submit", secondToken, new
        {
            orderId = secondOrder.Id,
            upiTransactionId = transactionId.ToLowerInvariant(),
            customerConfirmedPayment = true,
            customerPhone = "9876543210"
        });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task CustomerCannotSubmitPaymentForAnotherCustomersOrder()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);
        var ownerToken = await RegisterCustomerAsync();
        var attackerToken = await RegisterCustomerAsync();
        var order = await CreateOrderAsync(ownerToken, product.Id);

        var response = await SendAsync(HttpMethod.Post, "/api/payments/submit", attackerToken, new
        {
            orderId = order.Id,
            upiTransactionId = NewTransactionId(),
            customerConfirmedPayment = true,
            customerPhone = "9876543210"
        });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task CustomerCannotApprovePayment()
    {
        var context = await CreatePendingPurchaseAsync();

        var response = await SendAsync(
            HttpMethod.Post,
            $"/api/admin/payments/{context.Payment.Id}/approve",
            context.CustomerToken,
            new { adminRemarks = "self approve" });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task AdminApproval_MarksPaymentPaidOrderPaidAndGrantsAccess()
    {
        var context = await CreatePendingPurchaseAsync(price: 299m);

        var approve = await ApproveAsync(context.AdminToken, context.Payment.Id, "Verified in GPay");
        Assert.Equal(HttpStatusCode.OK, approve.StatusCode);
        var approved = await approve.Content.ReadFromJsonAsync<PaymentDto>();
        Assert.Equal("Paid", approved!.Status);
        Assert.NotNull(approved.VerifiedAt);
        Assert.NotNull(approved.VerifiedBy);
        Assert.Equal("Verified in GPay", approved.AdminRemarks);

        var orderResponse = await SendAsync(HttpMethod.Get, $"/api/orders/{context.Order.Id}", context.CustomerToken);
        var order = await orderResponse.Content.ReadFromJsonAsync<OrderDto>();
        Assert.Equal("Paid", order!.Status);
        Assert.Equal("Active", order.AccessStatus);

        var access = await SendAsync(
            HttpMethod.Get,
            $"/api/products/{context.Product.Id}/access",
            context.CustomerToken);
        var accessDto = await access.Content.ReadFromJsonAsync<AccessCheckDto>();
        Assert.True(accessDto!.HasAccess);
        Assert.Equal("Active", accessDto.AccessStatus);
    }

    [Fact]
    public async Task AdminRejection_MarksPaymentAndOrderRejectedAndDeniesAccess()
    {
        var context = await CreatePendingPurchaseAsync();

        var reject = await RejectAsync(context.AdminToken, context.Payment.Id, "Transaction not found");
        Assert.Equal(HttpStatusCode.OK, reject.StatusCode);
        var rejected = await reject.Content.ReadFromJsonAsync<PaymentDto>();
        Assert.Equal("Rejected", rejected!.Status);
        Assert.Equal("Transaction not found", rejected.AdminRemarks);

        var orderResponse = await SendAsync(HttpMethod.Get, $"/api/orders/{context.Order.Id}", context.CustomerToken);
        var order = await orderResponse.Content.ReadFromJsonAsync<OrderDto>();
        Assert.Equal("Rejected", order!.Status);

        var access = await SendAsync(
            HttpMethod.Get,
            $"/api/products/{context.Product.Id}/access",
            context.CustomerToken);
        var accessDto = await access.Content.ReadFromJsonAsync<AccessCheckDto>();
        Assert.False(accessDto!.HasAccess);

        var resubmit = await SendAsync(HttpMethod.Post, "/api/payments/submit", context.CustomerToken, new
        {
            orderId = context.Order.Id,
            upiTransactionId = NewTransactionId(),
            customerConfirmedPayment = true,
            customerPhone = "9876543210"
        });
        Assert.Equal(HttpStatusCode.Conflict, resubmit.StatusCode);
    }

    [Fact]
    public async Task ApprovedPayment_CannotBeApprovedOrRejectedAgain()
    {
        var context = await CreatePendingPurchaseAsync();
        var approve = await ApproveAsync(context.AdminToken, context.Payment.Id);
        Assert.Equal(HttpStatusCode.OK, approve.StatusCode);

        var secondApprove = await ApproveAsync(context.AdminToken, context.Payment.Id);
        Assert.Equal(HttpStatusCode.Conflict, secondApprove.StatusCode);

        var reject = await RejectAsync(context.AdminToken, context.Payment.Id);
        Assert.Equal(HttpStatusCode.Conflict, reject.StatusCode);
    }

    [Fact]
    public async Task RejectedPayment_CannotBeApproved()
    {
        var context = await CreatePendingPurchaseAsync();
        var reject = await RejectAsync(context.AdminToken, context.Payment.Id);
        Assert.Equal(HttpStatusCode.OK, reject.StatusCode);

        var approve = await ApproveAsync(context.AdminToken, context.Payment.Id);
        Assert.Equal(HttpStatusCode.Conflict, approve.StatusCode);
    }

    [Fact]
    public async Task AdminPaymentQueues_ReflectApproval()
    {
        var context = await CreatePendingPurchaseAsync();

        var pendingResponse = await SendAsync(HttpMethod.Get, "/api/admin/payments/pending", context.AdminToken);
        var pending = await pendingResponse.Content.ReadFromJsonAsync<List<PaymentDto>>();
        Assert.Contains(pending!, p => p.Id == context.Payment.Id);

        var approve = await ApproveAsync(context.AdminToken, context.Payment.Id);
        Assert.Equal(HttpStatusCode.OK, approve.StatusCode);

        var pendingAfter = await SendAsync(HttpMethod.Get, "/api/admin/payments/pending", context.AdminToken);
        var pendingAfterList = await pendingAfter.Content.ReadFromJsonAsync<List<PaymentDto>>();
        Assert.DoesNotContain(pendingAfterList!, p => p.Id == context.Payment.Id);

        var paidResponse = await SendAsync(HttpMethod.Get, "/api/admin/payments?status=Paid", context.AdminToken);
        Assert.Equal(HttpStatusCode.OK, paidResponse.StatusCode);
        var paid = await paidResponse.Content.ReadFromJsonAsync<PagedResult<PaymentDto>>();
        Assert.Contains(paid!.Items, p => p.Id == context.Payment.Id);
        Assert.Equal(1, paid.TotalCount);
    }

    [Fact]
    public async Task CustomerCannotReadAnotherCustomersPayment()
    {
        var context = await CreatePendingPurchaseAsync();
        var otherToken = await RegisterCustomerAsync();

        var response = await SendAsync(
            HttpMethod.Get,
            $"/api/payments/{context.Payment.Id}",
            otherToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task CustomerPaymentHistory_ContainsSubmittedPayment()
    {
        var context = await CreatePendingPurchaseAsync();

        var response = await SendAsync(HttpMethod.Get, "/api/payments/my", context.CustomerToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payments = await response.Content.ReadFromJsonAsync<List<PaymentDto>>();
        Assert.Single(payments!);
        Assert.Equal(context.Payment.Id, payments![0].Id);
    }

    [Fact]
    public async Task AlreadyOwnedProduct_CannotBeOrderedAgain()
    {
        var context = await CreatePendingPurchaseAsync();
        var approve = await ApproveAsync(context.AdminToken, context.Payment.Id);
        Assert.Equal(HttpStatusCode.OK, approve.StatusCode);

        var response = await SendAsync(HttpMethod.Post, "/api/orders", context.CustomerToken, new
        {
            productId = context.Product.Id
        });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }
}
