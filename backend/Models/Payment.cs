namespace DigitalProductPlatform.Api.Models;

public class Payment
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OrderId { get; set; }
    public Guid UserId { get; set; }
    public Guid ProductId { get; set; }
    public decimal Amount { get; set; }
    public string UPITransactionId { get; set; } = string.Empty;
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;
    public DateTime? VerifiedAt { get; set; }
    public Guid? VerifiedBy { get; set; }
    public string? AdminRemarks { get; set; }
    public bool CustomerConfirmedPayment { get; set; }
    public DateTime? CustomerConfirmedAt { get; set; }
    public string? CustomerPhone { get; set; }

    public Order Order { get; set; } = null!;
    public User User { get; set; } = null!;
    public Product Product { get; set; } = null!;
}
