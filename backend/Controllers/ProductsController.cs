using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Net.Http.Headers;

namespace DigitalProductPlatform.Api.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    private readonly IProductService _productService;
    private readonly ICurrentUserService _currentUser;

    public ProductsController(IProductService productService, ICurrentUserService currentUser)
    {
        _productService = productService;
        _currentUser = currentUser;
    }

    [HttpGet]
    [AllowAnonymous]
    public async Task<ActionResult<IReadOnlyList<ProductDto>>> GetProducts(
        [FromQuery] string? search,
        CancellationToken ct)
    {
        return Ok(await _productService.GetPublishedAsync(search, ct));
    }

    [HttpGet("{id:guid}")]
    [AllowAnonymous]
    public async Task<ActionResult<ProductDto>> GetProduct(Guid id, CancellationToken ct)
    {
        return Ok(await _productService.GetPublishedByIdAsync(id, ct));
    }

    [HttpGet("{id:guid}/cover")]
    [AllowAnonymous]
    public async Task<IActionResult> GetCover(Guid id, CancellationToken ct)
    {
        var file = await _productService.GetCoverAsync(id, User.IsAdmin(), ct);
        Response.Headers.CacheControl = "public, max-age=300";
        Response.Headers["X-Content-Type-Options"] = "nosniff";
        return File(file.Content, file.ContentType, enableRangeProcessing: false);
    }

    [HttpGet("{id:guid}/access")]
    [Authorize]
    public async Task<ActionResult<AccessCheckDto>> GetAccess(Guid id, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return Ok(await _productService.CheckAccessAsync(id, userId, ct));
    }

    [HttpGet("{id:guid}/pdf")]
    [Authorize]
    public async Task<IActionResult> GetPdf(Guid id, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var (file, downloadName) = await _productService.GetPdfAsync(id, userId, User.IsAdmin(), ct);

        Response.Headers.CacheControl = "private, no-store, max-age=0";
        Response.Headers["X-Robots-Tag"] = "noindex, nofollow, noarchive";
        Response.Headers["X-Content-Type-Options"] = "nosniff";

        var disposition = new ContentDispositionHeaderValue("inline");
        disposition.SetHttpFileName(downloadName);
        Response.Headers.ContentDisposition = disposition.ToString();

        return File(file.Content, file.ContentType, enableRangeProcessing: true);
    }
}
