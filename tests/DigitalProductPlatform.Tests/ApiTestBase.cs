using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using DigitalProductPlatform.Api.DTOs;

namespace DigitalProductPlatform.Tests;

public abstract class ApiTestBase : IAsyncLifetime, IDisposable
{
    protected ApiFactory Factory { get; }
    protected HttpClient Client { get; private set; } = null!;

    protected ApiTestBase()
    {
        Factory = new ApiFactory();
    }

    public Task InitializeAsync()
    {
        Client = Factory.CreateClient();
        return Task.CompletedTask;
    }

    public Task DisposeAsync()
    {
        Client.Dispose();
        Factory.Dispose();

        try
        {
            if (Directory.Exists(Factory.StorageRoot))
            {
                Directory.Delete(Factory.StorageRoot, recursive: true);
            }
        }
        catch (IOException)
        {
        }

        return Task.CompletedTask;
    }

    public void Dispose()
    {
    }

    protected static string NewEmail() => $"customer-{Guid.NewGuid():N}@example.com";

    protected static string NewTransactionId() =>
        "TXN" + Guid.NewGuid().ToString("N")[..12].ToUpperInvariant();

    protected async Task<HttpResponseMessage> SendAsync(
        HttpMethod method,
        string url,
        string? token = null,
        object? body = null)
    {
        var request = new HttpRequestMessage(method, url);
        if (!string.IsNullOrWhiteSpace(token))
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        }

        if (body is not null)
        {
            request.Content = JsonContent.Create(body);
        }

        return await Client.SendAsync(request);
    }

    protected async Task<string> RegisterCustomerAsync(string? email = null, string? password = null)
    {
        var response = await SendAsync(HttpMethod.Post, "/api/auth/register", body: new
        {
            name = "Test Customer",
            email = email ?? NewEmail(),
            password = password ?? TestConstants.CustomerPassword,
            confirmPassword = password ?? TestConstants.CustomerPassword
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(auth);
        return auth!.Token;
    }

    protected async Task<string> GetAdminTokenAsync()
    {
        var response = await SendAsync(HttpMethod.Post, "/api/auth/login", body: new
        {
            email = TestConstants.AdminEmail,
            password = TestConstants.AdminPassword
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(auth);
        return auth!.Token;
    }

    protected async Task<ProductDto> CreateProductAsync(
        string adminToken,
        decimal price = 199m,
        string name = "30-Day Money Making Guide",
        bool publish = false)
    {
        var createResponse = await SendAsync(HttpMethod.Post, "/api/admin/products", adminToken, new
        {
            name,
            description = "A practical 30-day digital guide to building a reliable income stream online.",
            whatsIncluded = "30 daily action steps\nPrintable worksheets\nBonus resource list",
            benefits = "Clear daily plan\nBeginner friendly\nLifetime access",
            price
        });

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var product = await createResponse.Content.ReadFromJsonAsync<ProductDto>();
        Assert.NotNull(product);

        var uploadResponse = await UploadFileAsync(
            $"/api/admin/products/{product!.Id}/upload-pdf",
            adminToken,
            "guide.pdf",
            "application/pdf",
            TestConstants.PdfBytes);
        Assert.Equal(HttpStatusCode.OK, uploadResponse.StatusCode);

        var updated = await uploadResponse.Content.ReadFromJsonAsync<ProductDto>();
        Assert.NotNull(updated);

        if (publish)
        {
            var publishResponse = await SendAsync(
                HttpMethod.Post,
                $"/api/admin/products/{product.Id}/publish",
                adminToken);
            Assert.Equal(HttpStatusCode.OK, publishResponse.StatusCode);
            updated = await publishResponse.Content.ReadFromJsonAsync<ProductDto>();
        }

        return updated!;
    }

    protected async Task<HttpResponseMessage> UploadFileAsync(
        string url,
        string token,
        string fileName,
        string contentType,
        byte[] bytes)
    {
        using var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        form.Add(file, "file", fileName);

        using var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = form };
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await Client.SendAsync(request);
    }

    protected async Task<OrderDto> CreateOrderAsync(string token, Guid productId)
    {
        var response = await SendAsync(HttpMethod.Post, "/api/orders", token, new { productId });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var order = await response.Content.ReadFromJsonAsync<OrderDto>();
        Assert.NotNull(order);
        return order!;
    }

    protected async Task<PaymentDto> SubmitPaymentAsync(string token, Guid orderId, string? transactionId = null)
    {
        var response = await SendAsync(HttpMethod.Post, "/api/payments/submit", token, new
        {
            orderId,
            upiTransactionId = transactionId ?? NewTransactionId(),
            customerConfirmedPayment = true,
            customerPhone = "9876543210"
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var payment = await response.Content.ReadFromJsonAsync<PaymentDto>();
        Assert.NotNull(payment);
        return payment!;
    }

    protected async Task<HttpResponseMessage> ApproveAsync(string adminToken, Guid paymentId, string? remarks = null)
    {
        return await SendAsync(
            HttpMethod.Post,
            $"/api/admin/payments/{paymentId}/approve",
            adminToken,
            new { adminRemarks = remarks });
    }

    protected async Task<HttpResponseMessage> RejectAsync(string adminToken, Guid paymentId, string? remarks = null)
    {
        return await SendAsync(
            HttpMethod.Post,
            $"/api/admin/payments/{paymentId}/reject",
            adminToken,
            new { adminRemarks = remarks });
    }

    protected async Task<PurchaseContext> CreatePendingPurchaseAsync(decimal price = 199m)
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, price, publish: true);
        var customerToken = await RegisterCustomerAsync();
        var order = await CreateOrderAsync(customerToken, product.Id);
        var payment = await SubmitPaymentAsync(customerToken, order.Id);
        return new PurchaseContext(adminToken, customerToken, product, order, payment);
    }

    protected record PurchaseContext(
        string AdminToken,
        string CustomerToken,
        ProductDto Product,
        OrderDto Order,
        PaymentDto Payment);
}
