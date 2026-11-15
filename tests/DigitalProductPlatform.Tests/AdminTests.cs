using System.Net;
using System.Net.Http.Json;
using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;

namespace DigitalProductPlatform.Tests;

public class AdminTests : ApiTestBase
{
    [Fact]
    public async Task DashboardStats_ReflectSalesAndPaymentCounts()
    {
        var context = await CreatePendingPurchaseAsync(price: 199m);
        await ApproveAsync(context.AdminToken, context.Payment.Id);

        var response = await SendAsync(HttpMethod.Get, "/api/admin/dashboard/stats", context.AdminToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var stats = await response.Content.ReadFromJsonAsync<DashboardStatsDto>();

        Assert.NotNull(stats);
        Assert.Equal(1, stats!.TotalProducts);
        Assert.Equal(1, stats.PublishedProducts);
        Assert.Equal(1, stats.TotalCustomers);
        Assert.Equal(1, stats.TotalOrders);
        Assert.Equal(0, stats.PendingPayments);
        Assert.Equal(1, stats.ApprovedPayments);
        Assert.Equal(0, stats.RejectedPayments);
        Assert.Equal(199m, stats.TotalSales);
    }

    [Fact]
    public async Task CustomerDirectory_ShowsSpendForApprovedPayments()
    {
        var context = await CreatePendingPurchaseAsync(price: 149m);
        await ApproveAsync(context.AdminToken, context.Payment.Id);

        var response = await SendAsync(HttpMethod.Get, "/api/admin/customers", context.AdminToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var customers = await response.Content.ReadFromJsonAsync<List<CustomerDto>>();

        Assert.Single(customers!);
        Assert.Equal(149m, customers![0].TotalSpent);
        Assert.Equal(1, customers[0].TotalOrders);
    }

    [Fact]
    public async Task AdminOrders_IncludeCustomerAndPaymentDetails()
    {
        var context = await CreatePendingPurchaseAsync();

        var response = await SendAsync(HttpMethod.Get, "/api/admin/orders", context.AdminToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var result = await response.Content.ReadFromJsonAsync<PagedResult<AdminOrderDto>>();

        Assert.NotNull(result);
        Assert.Equal(1, result!.TotalCount);
        var order = result.Items[0];
        Assert.Equal(context.Order.OrderNumber, order.OrderNumber);
        Assert.Equal(context.Product.Name, order.ProductName);
        Assert.Equal("Pending", order.Status);
        Assert.NotNull(order.Payment);
        Assert.Equal("Pending", order.Payment!.Status);
        Assert.False(string.IsNullOrWhiteSpace(order.CustomerEmail));
    }

    [Fact]
    public async Task AdminOrders_CanFilterByStatus()
    {
        var context = await CreatePendingPurchaseAsync();
        await RejectAsync(context.AdminToken, context.Payment.Id);

        var pending = await SendAsync(
            HttpMethod.Get,
            "/api/admin/orders?status=Pending",
            context.AdminToken);
        var pendingResult = await pending.Content.ReadFromJsonAsync<PagedResult<AdminOrderDto>>();
        Assert.Empty(pendingResult!.Items);

        var rejected = await SendAsync(
            HttpMethod.Get,
            "/api/admin/orders?status=Rejected",
            context.AdminToken);
        var rejectedResult = await rejected.Content.ReadFromJsonAsync<PagedResult<AdminOrderDto>>();
        Assert.Single(rejectedResult!.Items);
    }
}
