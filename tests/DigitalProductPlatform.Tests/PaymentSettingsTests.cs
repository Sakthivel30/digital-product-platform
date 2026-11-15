using System.Net;
using System.Net.Http.Json;
using DigitalProductPlatform.Api.DTOs;

namespace DigitalProductPlatform.Tests;

public class PaymentSettingsTests : ApiTestBase
{
    [Fact]
    public async Task AuthenticatedCustomer_CanLoadPaymentSettings()
    {
        var token = await RegisterCustomerAsync();

        var response = await SendAsync(HttpMethod.Get, "/api/payment-settings", token);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var settings = await response.Content.ReadFromJsonAsync<PaymentSettingsDto>();
        Assert.NotNull(settings);
        Assert.False(settings!.IsQrConfigured);
        Assert.False(string.IsNullOrWhiteSpace(settings.PaymentInstructions));
    }

    [Fact]
    public async Task UnauthenticatedPaymentSettings_ReturnUnauthorized()
    {
        var response = await SendAsync(HttpMethod.Get, "/api/payment-settings");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);

        var qr = await SendAsync(HttpMethod.Get, "/api/payment-settings/qr");
        Assert.Equal(HttpStatusCode.Unauthorized, qr.StatusCode);
    }

    [Fact]
    public async Task Customer_CannotUpdatePaymentSettings()
    {
        var token = await RegisterCustomerAsync();
        var response = await SendAsync(HttpMethod.Put, "/api/admin/payment-settings", token, new
        {
            upiId = "attacker@bank",
            paymentInstructions = "Some instructions long enough to pass validation."
        });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Admin_CanUpdateUpiIdAndInstructions_AndCustomerSeesThem()
    {
        var adminToken = await GetAdminTokenAsync();
        var customerToken = await RegisterCustomerAsync();

        var update = await SendAsync(HttpMethod.Put, "/api/admin/payment-settings", adminToken, new
        {
            upiId = "store@upi",
            paymentInstructions = "Scan the QR, pay the exact amount, then submit your UPI reference ID."
        });
        Assert.Equal(HttpStatusCode.OK, update.StatusCode);

        var get = await SendAsync(HttpMethod.Get, "/api/payment-settings", customerToken);
        var settings = await get.Content.ReadFromJsonAsync<PaymentSettingsDto>();
        Assert.Equal("store@upi", settings!.UPIId);
        Assert.Equal("Scan the QR, pay the exact amount, then submit your UPI reference ID.",
            settings.PaymentInstructions);
    }

    [Fact]
    public async Task Admin_InvalidUpiId_ReturnsBadRequest()
    {
        var adminToken = await GetAdminTokenAsync();
        var response = await SendAsync(HttpMethod.Put, "/api/admin/payment-settings", adminToken, new
        {
            upiId = "not-a-upi-id",
            paymentInstructions = "These instructions are long enough to pass the minimum length."
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Admin_CanUploadQr_AndCustomerCanFetchIt()
    {
        var adminToken = await GetAdminTokenAsync();
        var customerToken = await RegisterCustomerAsync();

        var upload = await UploadFileAsync(
            "/api/admin/payment-settings/qr",
            adminToken,
            "upi-qr.png",
            "image/png",
            TestConstants.PngBytes);
        Assert.Equal(HttpStatusCode.OK, upload.StatusCode);

        var settingsResponse = await SendAsync(HttpMethod.Get, "/api/payment-settings", customerToken);
        var settings = await settingsResponse.Content.ReadFromJsonAsync<PaymentSettingsDto>();
        Assert.True(settings!.IsQrConfigured);
        Assert.NotNull(settings.QRCodeUrl);

        var qrResponse = await SendAsync(HttpMethod.Get, "/api/payment-settings/qr", customerToken);
        Assert.Equal(HttpStatusCode.OK, qrResponse.StatusCode);
        Assert.Equal("image/png", qrResponse.Content.Headers.ContentType?.MediaType);
    }
}
