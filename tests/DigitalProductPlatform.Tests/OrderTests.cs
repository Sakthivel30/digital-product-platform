using System.Net;
using System.Net.Http.Json;
using DigitalProductPlatform.Api.DTOs;

namespace DigitalProductPlatform.Tests;

public class OrderTests : ApiTestBase
{
    [Fact]
    public async Task CreateOrder_WithoutLogin_ReturnsUnauthorized()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);

        var response = await SendAsync(HttpMethod.Post, "/api/orders", body: new { productId = product.Id });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task CreateOrder_UsesServerSideProductPrice()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, price: 499m, publish: true);
        var customerToken = await RegisterCustomerAsync();

        var response = await SendAsync(HttpMethod.Post, "/api/orders", customerToken, new
        {
            productId = product.Id,
            amount = 1m
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var order = await response.Content.ReadFromJsonAsync<OrderDto>();
        Assert.Equal(499m, order!.Amount);
        Assert.Equal("Pending", order.Status);
        Assert.StartsWith("ORD-", order.OrderNumber);
    }

    [Fact]
    public async Task CreateOrder_ForDraftProduct_ReturnsNotFound()
    {
        var adminToken = await GetAdminTokenAsync();
        var draft = await CreateProductAsync(adminToken);
        var customerToken = await RegisterCustomerAsync();

        var response = await SendAsync(HttpMethod.Post, "/api/orders", customerToken, new { productId = draft.Id });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task CreateOrder_WithExistingPendingOrder_ReusesSameOrder()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);
        var customerToken = await RegisterCustomerAsync();

        var first = await CreateOrderAsync(customerToken, product.Id);
        var second = await CreateOrderAsync(customerToken, product.Id);

        Assert.Equal(first.Id, second.Id);
        Assert.Equal(first.OrderNumber, second.OrderNumber);
    }

    [Fact]
    public async Task CustomerCannotReadAnotherCustomersOrder()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);
        var ownerToken = await RegisterCustomerAsync();
        var otherToken = await RegisterCustomerAsync();
        var order = await CreateOrderAsync(ownerToken, product.Id);

        var response = await SendAsync(HttpMethod.Get, $"/api/orders/{order.Id}", otherToken);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task MyOrders_ReturnsOnlyOwnOrders()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);
        var firstToken = await RegisterCustomerAsync();
        var secondToken = await RegisterCustomerAsync();

        var firstOrder = await CreateOrderAsync(firstToken, product.Id);
        await CreateOrderAsync(secondToken, product.Id);

        var response = await SendAsync(HttpMethod.Get, "/api/orders/my-orders", firstToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var orders = await response.Content.ReadFromJsonAsync<List<OrderDto>>();

        Assert.Single(orders!);
        Assert.Equal(firstOrder.Id, orders![0].Id);
    }
}
