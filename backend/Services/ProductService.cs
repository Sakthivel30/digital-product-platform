using DigitalProductPlatform.Api.Data;
using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DigitalProductPlatform.Api.Services;

public interface IProductService
{
    Task<IReadOnlyList<ProductDto>> GetPublishedAsync(string? search, CancellationToken ct = default);
    Task<ProductDto> GetPublishedByIdAsync(Guid id, CancellationToken ct = default);
    Task<IReadOnlyList<ProductDto>> GetAdminProductsAsync(string? search, ProductStatus? status, CancellationToken ct = default);
    Task<ProductDto> GetAdminByIdAsync(Guid id, CancellationToken ct = default);
    Task<ProductDto> CreateAsync(CreateProductRequest request, CancellationToken ct = default);
    Task<ProductDto> UpdateAsync(Guid id, UpdateProductRequest request, CancellationToken ct = default);
    Task<ProductDto> PublishAsync(Guid id, CancellationToken ct = default);
    Task<ProductDto> UnpublishAsync(Guid id, CancellationToken ct = default);
    Task ArchiveAsync(Guid id, CancellationToken ct = default);
    Task<ProductDto> UploadPdfAsync(Guid id, IFormFile file, CancellationToken ct = default);
    Task<ProductDto> UploadCoverAsync(Guid id, IFormFile file, CancellationToken ct = default);
    Task<StoredFile> GetCoverAsync(Guid id, bool isAdmin, CancellationToken ct = default);
    Task<(StoredFile File, string DownloadName)> GetPdfAsync(Guid id, Guid userId, bool isAdmin, CancellationToken ct = default);
    Task<AccessCheckDto> CheckAccessAsync(Guid id, Guid userId, CancellationToken ct = default);
    Task<Product?> FindPublishedAsync(Guid id, CancellationToken ct = default);
}

public class ProductService : IProductService
{
    private readonly AppDbContext _db;
    private readonly IFileStorage _storage;
    private readonly StorageSettings _storageSettings;

    public ProductService(AppDbContext db, IFileStorage storage, IOptions<StorageSettings> storageSettings)
    {
        _db = db;
        _storage = storage;
        _storageSettings = storageSettings.Value;
    }

    public async Task<IReadOnlyList<ProductDto>> GetPublishedAsync(string? search, CancellationToken ct = default)
    {
        var query = _db.Products.AsNoTracking()
            .Where(p => p.Status == ProductStatus.Published);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(p => p.Name.ToLower().Contains(term) || p.Description.ToLower().Contains(term));
        }

        var products = await query
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(ct);

        return products.Select(Map).ToList();
    }

    public async Task<ProductDto> GetPublishedByIdAsync(Guid id, CancellationToken ct = default)
    {
        var product = await _db.Products.AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id && p.Status == ProductStatus.Published, ct)
            ?? throw ApiException.NotFound("Product not found or not available.");

        return Map(product);
    }

    public async Task<IReadOnlyList<ProductDto>> GetAdminProductsAsync(string? search, ProductStatus? status, CancellationToken ct = default)
    {
        var query = _db.Products.AsNoTracking().AsQueryable();

        if (status.HasValue)
        {
            query = query.Where(p => p.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(p => p.Name.ToLower().Contains(term));
        }

        var products = await query.OrderByDescending(p => p.CreatedAt).ToListAsync(ct);
        return products.Select(Map).ToList();
    }

    public async Task<ProductDto> GetAdminByIdAsync(Guid id, CancellationToken ct = default)
    {
        var product = await _db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id, ct)
                      ?? throw ApiException.NotFound("Product not found.");

        return Map(product);
    }

    public async Task<ProductDto> CreateAsync(CreateProductRequest request, CancellationToken ct = default)
    {
        var product = new Product
        {
            Name = request.Name.Trim(),
            Description = request.Description.Trim(),
            WhatsIncluded = (request.WhatsIncluded ?? string.Empty).Trim(),
            Benefits = (request.Benefits ?? string.Empty).Trim(),
            Price = request.Price,
            Status = ProductStatus.Draft,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Products.Add(product);
        await _db.SaveChangesAsync(ct);
        return Map(product);
    }

    public async Task<ProductDto> UpdateAsync(Guid id, UpdateProductRequest request, CancellationToken ct = default)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id, ct)
                      ?? throw ApiException.NotFound("Product not found.");

        product.Name = request.Name.Trim();
        product.Description = request.Description.Trim();
        product.WhatsIncluded = (request.WhatsIncluded ?? string.Empty).Trim();
        product.Benefits = (request.Benefits ?? string.Empty).Trim();
        product.Price = request.Price;
        product.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Map(product);
    }

    public async Task<ProductDto> PublishAsync(Guid id, CancellationToken ct = default)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id, ct)
                      ?? throw ApiException.NotFound("Product not found.");

        if (string.IsNullOrWhiteSpace(product.PdfStorageKey))
        {
            throw ApiException.Unprocessable("Upload the product PDF before publishing.");
        }

        if (product.Status == ProductStatus.Archived)
        {
            throw ApiException.Unprocessable("Archived products cannot be published.");
        }

        product.Status = ProductStatus.Published;
        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Map(product);
    }

    public async Task<ProductDto> UnpublishAsync(Guid id, CancellationToken ct = default)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id, ct)
                      ?? throw ApiException.NotFound("Product not found.");

        if (product.Status == ProductStatus.Archived)
        {
            throw ApiException.Unprocessable("Archived products cannot be unpublished.");
        }

        product.Status = ProductStatus.Draft;
        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return Map(product);
    }

    public async Task ArchiveAsync(Guid id, CancellationToken ct = default)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id, ct)
                      ?? throw ApiException.NotFound("Product not found.");

        product.Status = ProductStatus.Archived;
        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }

    public async Task<ProductDto> UploadPdfAsync(Guid id, IFormFile file, CancellationToken ct = default)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id, ct)
                      ?? throw ApiException.NotFound("Product not found.");

        await FileContentTypes.ValidatePdfAsync(file, _storageSettings.MaxPdfSizeMb * 1024L * 1024L, ct);

        await using var stream = file.OpenReadStream();
        var key = await _storage.SaveAsync(stream, "document.pdf", $"products/{product.Id}/pdf", ct);
        var oldKey = product.PdfStorageKey;

        try
        {
            product.PdfStorageKey = key;
            product.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
        catch
        {
            await _storage.DeleteAsync(key, CancellationToken.None);
            throw;
        }

        if (!string.IsNullOrWhiteSpace(oldKey))
        {
            await _storage.DeleteAsync(oldKey, CancellationToken.None);
        }

        return Map(product);
    }

    public async Task<ProductDto> UploadCoverAsync(Guid id, IFormFile file, CancellationToken ct = default)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id, ct)
                      ?? throw ApiException.NotFound("Product not found.");

        var contentType = await FileContentTypes.ValidateImageAsync(file, _storageSettings.MaxImageSizeMb * 1024L * 1024L, ct);
        var extension = FileContentTypes.ExtensionForContentType(contentType);

        await using var stream = file.OpenReadStream();
        var key = await _storage.SaveAsync(stream, $"cover{extension}", $"products/{product.Id}/cover", ct);
        var oldKey = product.CoverImageStorageKey;

        try
        {
            product.CoverImageStorageKey = key;
            product.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
        catch
        {
            await _storage.DeleteAsync(key, CancellationToken.None);
            throw;
        }

        if (!string.IsNullOrWhiteSpace(oldKey))
        {
            await _storage.DeleteAsync(oldKey, CancellationToken.None);
        }

        return Map(product);
    }

    public async Task<StoredFile> GetCoverAsync(Guid id, bool isAdmin, CancellationToken ct = default)
    {
        var product = await _db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id, ct)
                      ?? throw ApiException.NotFound("Product not found.");

        if (product.Status == ProductStatus.Draft && !isAdmin)
        {
            throw ApiException.NotFound("Cover image not available.");
        }

        if (string.IsNullOrWhiteSpace(product.CoverImageStorageKey))
        {
            throw ApiException.NotFound("This product has no cover image.");
        }

        return await _storage.OpenReadAsync(product.CoverImageStorageKey, ct)
               ?? throw ApiException.NotFound("Cover image not available.");
    }

    public async Task<(StoredFile File, string DownloadName)> GetPdfAsync(Guid id, Guid userId, bool isAdmin, CancellationToken ct = default)
    {
        var product = await _db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id, ct)
                      ?? throw ApiException.NotFound("Product not found.");

        if (string.IsNullOrWhiteSpace(product.PdfStorageKey))
        {
            throw ApiException.NotFound("The PDF for this product is not available yet.");
        }

        if (!isAdmin)
        {
            var hasActiveAccess = await _db.ProductAccesses.AsNoTracking()
                .AnyAsync(a => a.UserId == userId && a.ProductId == id && a.AccessStatus == AccessStatus.Active, ct);

            if (!hasActiveAccess)
            {
                throw ApiException.Forbidden(
                    "You do not have active access to this PDF. Access is granted after your payment is approved.");
            }
        }

        var file = await _storage.OpenReadAsync(product.PdfStorageKey, ct)
                   ?? throw ApiException.NotFound("The PDF file could not be found in storage.");

        var safeName = SanitizeFileName(product.Name) + ".pdf";
        return (file, safeName);
    }

    public async Task<AccessCheckDto> CheckAccessAsync(Guid id, Guid userId, CancellationToken ct = default)
    {
        var product = await _db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id, ct)
                      ?? throw ApiException.NotFound("Product not found.");

        var access = await _db.ProductAccesses.AsNoTracking()
            .FirstOrDefaultAsync(a => a.UserId == userId && a.ProductId == id, ct);

        return new AccessCheckDto(
            access?.AccessStatus == AccessStatus.Active,
            access?.AccessStatus.ToString() ?? "None",
            product.Id,
            product.Name);
    }

    public Task<Product?> FindPublishedAsync(Guid id, CancellationToken ct = default) =>
        _db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id && p.Status == ProductStatus.Published, ct);

    private static ProductDto Map(Product product)
    {
        var coverUrl = string.IsNullOrWhiteSpace(product.CoverImageStorageKey)
            ? null
            : $"/api/products/{product.Id}/cover?v={product.UpdatedAt.Ticks}";

        return new ProductDto(
            product.Id,
            product.Name,
            product.Description,
            product.WhatsIncluded,
            product.Benefits,
            product.Price,
            coverUrl,
            product.Status.ToString(),
            !string.IsNullOrWhiteSpace(product.PdfStorageKey),
            product.CreatedAt,
            product.UpdatedAt);
    }

    private static string SanitizeFileName(string name)
    {
        var invalid = Path.GetInvalidFileNameChars();
        var cleaned = new string(name.Select(c => invalid.Contains(c) ? '-' : c).ToArray()).Trim();
        return string.IsNullOrWhiteSpace(cleaned) ? "product" : cleaned;
    }
}
