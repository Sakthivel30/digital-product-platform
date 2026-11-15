using System.ComponentModel.DataAnnotations;

namespace DigitalProductPlatform.Api.DTOs;

public record PaymentSummaryDto(
    Guid Id,
    string Status,
    string UPITransactionId,
    decimal Amount,
    DateTime SubmittedAt,
    DateTime? VerifiedAt,
    string? AdminRemarks);

public record OrderDto(
    Guid Id,
    string OrderNumber,
    Guid ProductId,
    string ProductName,
    string? CoverImageUrl,
    decimal Amount,
    string Status,
    DateTime CreatedAt,
    PaymentSummaryDto? Payment,
    string? AccessStatus);

public record AdminOrderDto(
    Guid Id,
    string OrderNumber,
    Guid ProductId,
    string ProductName,
    string? CoverImageUrl,
    decimal Amount,
    string Status,
    DateTime CreatedAt,
    PaymentSummaryDto? Payment,
    string? AccessStatus,
    Guid CustomerId,
    string CustomerName,
    string CustomerEmail);

public class CreateOrderRequest
{
    [Required(ErrorMessage = "Product is required.")]
    public Guid ProductId { get; set; }
}
