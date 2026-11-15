using System.Net;
using System.Net.Http.Json;
using DigitalProductPlatform.Api.DTOs;

namespace DigitalProductPlatform.Tests;

public class ProductTests : ApiTestBase
{
    [Fact]
    public async Task PublicProductList_OnlyShowsPublishedProducts()
    {
        var adminToken = await GetAdminTokenAsync();
        var draft = await CreateProductAsync(adminToken, name: "Draft Guide");
        var published = await CreateProductAsync(adminToken, name: "Published Guide", publish: true);

        var response = await SendAsync(HttpMethod.Get, "/api/products");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var products = await response.Content.ReadFromJsonAsync<List<ProductDto>>();

        Assert.Contains(products!, p => p.Id == published.Id);
        Assert.DoesNotContain(products!, p => p.Id == draft.Id);
    }

    [Fact]
    public async Task PublicProductDetail_ForDraft_ReturnsNotFound()
    {
        var adminToken = await GetAdminTokenAsync();
        var draft = await CreateProductAsync(adminToken);

        var response = await SendAsync(HttpMethod.Get, $"/api/products/{draft.Id}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task CreateProduct_AsCustomer_ReturnsForbidden()
    {
        var token = await RegisterCustomerAsync();
        var response = await SendAsync(HttpMethod.Post, "/api/admin/products", token, new
        {
            name = "Not Allowed",
            description = "A product that a customer must not be able to create directly.",
            price = 99
        });

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task CreateProduct_WithZeroPrice_ReturnsBadRequest()
    {
        var adminToken = await GetAdminTokenAsync();
        var response = await SendAsync(HttpMethod.Post, "/api/admin/products", adminToken, new
        {
            name = "Free Product",
            description = "This price should be rejected by validation because it is zero.",
            price = 0
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task PublishWithoutPdf_ReturnsUnprocessable()
    {
        var adminToken = await GetAdminTokenAsync();
        var create = await SendAsync(HttpMethod.Post, "/api/admin/products", adminToken, new
        {
            name = "No PDF Product",
            description = "This product has no PDF uploaded and therefore cannot be published.",
            price = 149
        });
        Assert.Equal(HttpStatusCode.Created, create.StatusCode);
        var product = await create.Content.ReadFromJsonAsync<ProductDto>();

        var publish = await SendAsync(HttpMethod.Post, $"/api/admin/products/{product!.Id}/publish", adminToken);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, publish.StatusCode);
    }

    [Fact]
    public async Task UploadNonPdfFile_ReturnsBadRequest()
    {
        var adminToken = await GetAdminTokenAsync();
        var create = await SendAsync(HttpMethod.Post, "/api/admin/products", adminToken, new
        {
            name = "Bad File Product",
            description = "This product upload test uses a text file instead of a real PDF.",
            price = 149
        });
        var product = await create.Content.ReadFromJsonAsync<ProductDto>();

        var upload = await UploadFileAsync(
            $"/api/admin/products/{product!.Id}/upload-pdf",
            adminToken,
            "not-a-pdf.pdf",
            "application/pdf",
            TestConstants.TextBytes);

        Assert.Equal(HttpStatusCode.BadRequest, upload.StatusCode);
    }

    [Fact]
    public async Task UploadPdf_ThenPublish_ProductBecomesVisible()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: false);
        Assert.True(product.HasPdf);
        Assert.Equal("Draft", product.Status);

        var publish = await SendAsync(HttpMethod.Post, $"/api/admin/products/{product.Id}/publish", adminToken);
        Assert.Equal(HttpStatusCode.OK, publish.StatusCode);
        var published = await publish.Content.ReadFromJsonAsync<ProductDto>();
        Assert.Equal("Published", published!.Status);

        var publicResponse = await SendAsync(HttpMethod.Get, $"/api/products/{product.Id}");
        Assert.Equal(HttpStatusCode.OK, publicResponse.StatusCode);
    }

    [Fact]
    public async Task UnpublishAndArchive_RemoveProductFromStorefront()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);

        var unpublish = await SendAsync(HttpMethod.Post, $"/api/admin/products/{product.Id}/unpublish", adminToken);
        Assert.Equal(HttpStatusCode.OK, unpublish.StatusCode);

        var afterUnpublish = await SendAsync(HttpMethod.Get, $"/api/products/{product.Id}");
        Assert.Equal(HttpStatusCode.NotFound, afterUnpublish.StatusCode);

        var republish = await SendAsync(HttpMethod.Post, $"/api/admin/products/{product.Id}/publish", adminToken);
        Assert.Equal(HttpStatusCode.OK, republish.StatusCode);

        var archive = await SendAsync(HttpMethod.Delete, $"/api/admin/products/{product.Id}", adminToken);
        Assert.Equal(HttpStatusCode.NoContent, archive.StatusCode);

        var afterArchive = await SendAsync(HttpMethod.Get, $"/api/products/{product.Id}");
        Assert.Equal(HttpStatusCode.NotFound, afterArchive.StatusCode);
    }

    [Fact]
    public async Task CoverImage_UploadAndFetch_WorksForPublishedProduct()
    {
        var adminToken = await GetAdminTokenAsync();
        var product = await CreateProductAsync(adminToken, publish: true);

        var upload = await UploadFileAsync(
            $"/api/admin/products/{product.Id}/upload-cover",
            adminToken,
            "cover.png",
            "image/png",
            TestConstants.PngBytes);
        Assert.Equal(HttpStatusCode.OK, upload.StatusCode);

        var cover = await SendAsync(HttpMethod.Get, $"/api/products/{product.Id}/cover");
        Assert.Equal(HttpStatusCode.OK, cover.StatusCode);
        Assert.Equal("image/png", cover.Content.Headers.ContentType?.MediaType);
    }
}
