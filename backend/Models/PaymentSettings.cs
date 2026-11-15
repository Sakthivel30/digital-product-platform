namespace DigitalProductPlatform.Api.Models;

public class PaymentSettings
{
    public int Id { get; set; } = 1;
    public string UPIId { get; set; } = string.Empty;
    public string? QRCodeStoragePath { get; set; }
    public string PaymentInstructions { get; set; } = string.Empty;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public Guid? UpdatedBy { get; set; }
}
