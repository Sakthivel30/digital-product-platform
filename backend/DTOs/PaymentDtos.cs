using System.ComponentModel.DataAnnotations;

namespace DigitalProductPlatform.Api.DTOs;

public record PaymentDto(
    Guid Id,
    Guid OrderId,
    string OrderNumber,
    Guid ProductId,
    string ProductName,
    Guid UserId,
    string CustomerName,
    string CustomerEmail,
    decimal Amount,
    string UPITransactionId,
    string Status,
    DateTime SubmittedAt,
    DateTime? VerifiedAt,
    Guid? VerifiedBy,
    string? AdminRemarks,
    bool CustomerConfirmedPayment,
    DateTime? CustomerConfirmedAt,
    string? CustomerPhone);

public class SubmitPaymentRequest
{
    [Required(ErrorMessage = "Order is required.")]
    public Guid OrderId { get; set; }

    [Required(ErrorMessage = "UPI transaction ID is required.")]
    [StringLength(64, MinimumLength = 6, ErrorMessage = "Enter a valid UPI transaction / reference ID.")]
    public string UPITransactionId { get; set; } = string.Empty;

    [Range(typeof(bool), "true", "true", ErrorMessage = "Please confirm that you have completed the payment.")]
    public bool CustomerConfirmedPayment { get; set; }

    [Required(ErrorMessage = "Customer phone number is required.")]
    [RegularExpression(@"^\+?[0-9]{10,13}$", ErrorMessage = "Enter a valid phone number.")]
    [StringLength(15)]
    public string CustomerPhone { get; set; } = string.Empty;
}

public class ApprovePaymentRequest
{
    [StringLength(1000, ErrorMessage = "Remarks cannot exceed 1000 characters.")]
    public string? AdminRemarks { get; set; }
}

public class RejectPaymentRequest
{
    [StringLength(1000, ErrorMessage = "Remarks cannot exceed 1000 characters.")]
    public string? AdminRemarks { get; set; }
}

public record PaymentSettingsDto(
    string UPIId,
    string? QRCodeUrl,
    bool IsQrConfigured,
    string PaymentInstructions,
    DateTime UpdatedAt);

public class UpdatePaymentSettingsRequest
{
    [Required(ErrorMessage = "UPI ID is required.")]
    [RegularExpression(@"^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$", ErrorMessage = "Enter a valid UPI ID, for example yourname@bank.")]
    [StringLength(120)]
    public string UPIId { get; set; } = string.Empty;

    [Required(ErrorMessage = "Payment instructions are required.")]
    [StringLength(2000, MinimumLength = 10, ErrorMessage = "Payment instructions must be between 10 and 2000 characters.")]
    public string PaymentInstructions { get; set; } = string.Empty;
}

public record DashboardStatsDto(
    int TotalProducts,
    int PublishedProducts,
    int TotalCustomers,
    int TotalOrders,
    int PendingPayments,
    int ApprovedPayments,
    int RejectedPayments,
    decimal TotalSales);

public record CustomerDto(
    Guid Id,
    string Name,
    string Email,
    bool IsActive,
    DateTime CreatedAt,
    int TotalOrders,
    decimal TotalSpent);
