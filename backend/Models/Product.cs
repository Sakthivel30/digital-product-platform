namespace DigitalProductPlatform.Api.Models;

public class Product
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string WhatsIncluded { get; set; } = string.Empty;
    public string Benefits { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public string? CoverImageStorageKey { get; set; }
    public string? PdfStorageKey { get; set; }
    public ProductStatus Status { get; set; } = ProductStatus.Draft;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Order> Orders { get; set; } = new List<Order>();
    public ICollection<ProductAccess> Accesses { get; set; } = new List<ProductAccess>();
}
