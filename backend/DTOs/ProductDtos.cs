using System.ComponentModel.DataAnnotations;

namespace DigitalProductPlatform.Api.DTOs;

public record ProductDto(
    Guid Id,
    string Name,
    string Description,
    string WhatsIncluded,
    string Benefits,
    decimal Price,
    string? CoverImageUrl,
    string Status,
    bool HasPdf,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public class CreateProductRequest
{
    [Required(ErrorMessage = "Product name is required.")]
    [StringLength(200, MinimumLength = 2, ErrorMessage = "Product name must be between 2 and 200 characters.")]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Description is required.")]
    [StringLength(5000, MinimumLength = 10, ErrorMessage = "Description must be between 10 and 5000 characters.")]
    public string Description { get; set; } = string.Empty;

    [Range(typeof(decimal), "1", "1000000", ErrorMessage = "Price must be greater than zero.")]
    public decimal Price { get; set; }

    [StringLength(4000)]
    public string? WhatsIncluded { get; set; }

    [StringLength(4000)]
    public string? Benefits { get; set; }
}

public class UpdateProductRequest
{
    [Required(ErrorMessage = "Product name is required.")]
    [StringLength(200, MinimumLength = 2, ErrorMessage = "Product name must be between 2 and 200 characters.")]
    public string Name { get; set; } = string.Empty;

    [Required(ErrorMessage = "Description is required.")]
    [StringLength(5000, MinimumLength = 10, ErrorMessage = "Description must be between 10 and 5000 characters.")]
    public string Description { get; set; } = string.Empty;

    [Range(typeof(decimal), "1", "1000000", ErrorMessage = "Price must be greater than zero.")]
    public decimal Price { get; set; }

    [StringLength(4000)]
    public string? WhatsIncluded { get; set; }

    [StringLength(4000)]
    public string? Benefits { get; set; }
}

public record AccessCheckDto(
    bool HasAccess,
    string AccessStatus,
    Guid ProductId,
    string ProductName);
