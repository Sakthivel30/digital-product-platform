using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using DigitalProductPlatform.Api.DTOs;

namespace DigitalProductPlatform.Tests;

public class PdfAccessTests : ApiTestBase
{
    [Fact]
    public async Task Pdf_WithoutAuthentication_ReturnsUnauthorized()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);

        var response = await SendAsync(HttpMethod.Get, $"/api/products/{product.Id}/pdf");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Pdf_ForCustomerWithoutPurchase_ReturnsForbidden()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);
        var customerToken = await RegisterCustomerAsync();

        var response = await SendAsync(HttpMethod.Get, $"/api/products/{product.Id}/pdf", customerToken);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Pdf_WhilePaymentPending_ReturnsForbidden()
    {
        var context = await CreatePendingPurchaseAsync();

        var response = await SendAsync(
            HttpMethod.Get,
            $"/api/products/{context.Product.Id}/pdf",
            context.CustomerToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Pdf_WhenPaymentRejected_ReturnsForbidden()
    {
        var context = await CreatePendingPurchaseAsync();
        await RejectAsync(context.AdminToken, context.Payment.Id, "Not found");

        var response = await SendAsync(
            HttpMethod.Get,
            $"/api/products/{context.Product.Id}/pdf",
            context.CustomerToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Pdf_AfterApproval_StreamsPdfToBuyer()
    {
        var context = await CreatePendingPurchaseAsync();
        var approve = await ApproveAsync(context.AdminToken, context.Payment.Id);
        Assert.Equal(HttpStatusCode.OK, approve.StatusCode);

        var response = await SendAsync(
            HttpMethod.Get,
            $"/api/products/{context.Product.Id}/pdf",
            context.CustomerToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/pdf", response.Content.Headers.ContentType?.MediaType);

        var disposition = response.Content.Headers.ContentDisposition;
        Assert.NotNull(disposition);
        Assert.Equal("inline", disposition!.DispositionType);

        var bytes = await response.Content.ReadAsByteArrayAsync();
        Assert.True(bytes.Length > 4);
        Assert.Equal("%PDF", System.Text.Encoding.ASCII.GetString(bytes, 0, 4));
    }

    [Fact]
    public async Task Pdf_OtherCustomerCannotUseApprovedBuyersAccess()
    {
        var context = await CreatePendingPurchaseAsync();
        await ApproveAsync(context.AdminToken, context.Payment.Id);
        var otherToken = await RegisterCustomerAsync();

        var response = await SendAsync(
            HttpMethod.Get,
            $"/api/products/{context.Product.Id}/pdf",
            otherToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Pdf_AdminCanAccessWithoutPurchase()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);

        var response = await SendAsync(HttpMethod.Get, $"/api/products/{product.Id}/pdf", adminToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task PublicProductPayload_DoesNotExposeStorageKeys()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);

        var response = await SendAsync(HttpMethod.Get, $"/api/products/{product.Id}");
        var json = await response.Content.ReadAsStringAsync();

        Assert.DoesNotContain("pdfStorageKey", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("coverImageStorageKey", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("App_Data", json, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task AccessEndpoint_ReportsNoneForUnpurchasedAndActiveForApproved()
    {
        var context = await CreatePendingPurchaseAsync();

        var before = await SendAsync(
            HttpMethod.Get,
            $"/api/products/{context.Product.Id}/access",
            context.CustomerToken);
        var beforeDto = await before.Content.ReadFromJsonAsync<AccessCheckDto>();
        Assert.False(beforeDto!.HasAccess);

        await ApproveAsync(context.AdminToken, context.Payment.Id);

        var after = await SendAsync(
            HttpMethod.Get,
            $"/api/products/{context.Product.Id}/access",
            context.CustomerToken);
        var afterDto = await after.Content.ReadFromJsonAsync<AccessCheckDto>();
        Assert.True(afterDto!.HasAccess);
    }
}
