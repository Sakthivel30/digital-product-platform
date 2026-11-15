using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Models;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DigitalProductPlatform.Api.Controllers;

[ApiController]
[Route("api/admin/products")]
[Authorize(Policy = AppConstants.AdminPolicy)]
public class AdminProductsController : ControllerBase
{
    private readonly IProductService _productService;

    public AdminProductsController(IProductService productService)
    {
        _productService = productService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProductDto>>> GetProducts(
        [FromQuery] string? search,
        [FromQuery] ProductStatus? status,
        CancellationToken ct)
    {
        return Ok(await _productService.GetAdminProductsAsync(search, status, ct));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProductDto>> GetProduct(Guid id, CancellationToken ct)
    {
        return Ok(await _productService.GetAdminByIdAsync(id, ct));
    }

    [HttpPost]
    public async Task<ActionResult<ProductDto>> CreateProduct(CreateProductRequest request, CancellationToken ct)
    {
        var product = await _productService.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, product);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ProductDto>> UpdateProduct(Guid id, UpdateProductRequest request, CancellationToken ct)
    {
        return Ok(await _productService.UpdateAsync(id, request, ct));
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> ArchiveProduct(Guid id, CancellationToken ct)
    {
        await _productService.ArchiveAsync(id, ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/publish")]
    public async Task<ActionResult<ProductDto>> Publish(Guid id, CancellationToken ct)
    {
        return Ok(await _productService.PublishAsync(id, ct));
    }

    [HttpPost("{id:guid}/unpublish")]
    public async Task<ActionResult<ProductDto>> Unpublish(Guid id, CancellationToken ct)
    {
        return Ok(await _productService.UnpublishAsync(id, ct));
    }

    [HttpPost("{id:guid}/upload-pdf")]
    [RequestSizeLimit(64 * 1024 * 1024)]
    public async Task<ActionResult<ProductDto>> UploadPdf(Guid id, [FromForm] IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
        {
            throw ApiException.BadRequest("Please choose a PDF file to upload.");
        }

        return Ok(await _productService.UploadPdfAsync(id, file, ct));
    }

    [HttpPost("{id:guid}/upload-cover")]
    [RequestSizeLimit(16 * 1024 * 1024)]
    public async Task<ActionResult<ProductDto>> UploadCover(Guid id, [FromForm] IFormFile file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
        {
            throw ApiException.BadRequest("Please choose a cover image to upload.");
        }

        return Ok(await _productService.UploadCoverAsync(id, file, ct));
    }
}
