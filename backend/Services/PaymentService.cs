using System.Text.RegularExpressions;
using DigitalProductPlatform.Api.Data;
using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DigitalProductPlatform.Api.Services;

public interface IPaymentService
{
    Task<PaymentDto> SubmitAsync(Guid userId, SubmitPaymentRequest request, CancellationToken ct = default);
    Task<PaymentDto> GetPaymentAsync(Guid paymentId, Guid userId, bool isAdmin, CancellationToken ct = default);
    Task<IReadOnlyList<PaymentDto>> GetMyPaymentsAsync(Guid userId, CancellationToken ct = default);
    Task<PagedResult<PaymentDto>> GetAdminPaymentsAsync(PaymentStatus? status, string? search, int page, int pageSize, CancellationToken ct = default);
    Task<IReadOnlyList<PaymentDto>> GetPendingPaymentsAsync(CancellationToken ct = default);
    Task<PaymentDto> ApproveAsync(Guid paymentId, Guid adminId, ApprovePaymentRequest request, CancellationToken ct = default);
    Task<PaymentDto> RejectAsync(Guid paymentId, Guid adminId, RejectPaymentRequest request, CancellationToken ct = default);
}

public partial class PaymentService : IPaymentService
{
    private readonly AppDbContext _db;

    public PaymentService(AppDbContext db)
    {
        _db = db;
    }

    [GeneratedRegex("^[A-Z0-9][A-Z0-9_-]{5,63}$", RegexOptions.IgnoreCase)]
    private static partial Regex TransactionIdRegex();

    public async Task<PaymentDto> SubmitAsync(Guid userId, SubmitPaymentRequest request, CancellationToken ct = default)
    {
        var transactionId = (request.UPITransactionId ?? string.Empty).Trim().ToUpperInvariant();

        if (!TransactionIdRegex().IsMatch(transactionId))
        {
            throw ApiException.BadRequest(
                "Enter a valid UPI transaction / reference ID (6-64 letters or digits).");
        }

        var order = await _db.Orders
            .Include(o => o.Payment)
            .Include(o => o.Product)
            .FirstOrDefaultAsync(o => o.Id == request.OrderId, ct)
            ?? throw ApiException.NotFound("Order not found.");

        if (order.UserId != userId)
        {
            throw ApiException.Forbidden("You are not allowed to pay for this order.");
        }

        if (order.Payment is not null)
        {
            throw order.Payment.Status switch
            {
                PaymentStatus.Pending => ApiException.Conflict(
                    "A payment for this order has already been submitted and is awaiting admin verification."),
                PaymentStatus.Paid => ApiException.Conflict("This order has already been paid."),
                _ => ApiException.Conflict(
                    "The payment for this order was rejected. Place a new order or contact support.")
            };
        }

        if (order.Status != OrderStatus.Pending)
        {
            throw order.Status switch
            {
                OrderStatus.Paid => ApiException.Conflict("This order has already been paid."),
                OrderStatus.Rejected => ApiException.Conflict(
                    "This order was rejected. Place a new order or contact support."),
                _ => ApiException.Conflict("This order can no longer accept a payment.")
            };
        }

        var duplicate = await _db.Payments.AsNoTracking()
            .AnyAsync(p => p.UPITransactionId == transactionId, ct);

        if (duplicate)
        {
            throw ApiException.Conflict(
                "This UPI transaction ID has already been submitted. Please check the reference ID.");
        }

        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw ApiException.NotFound("Account not found.");

        var payment = new Payment
        {
            OrderId = order.Id,
            UserId = userId,
            ProductId = order.ProductId,
            Amount = order.Amount,
            UPITransactionId = transactionId,
            Status = PaymentStatus.Pending,
            SubmittedAt = DateTime.UtcNow,
            CustomerConfirmedPayment = request.CustomerConfirmedPayment,
            CustomerConfirmedAt = request.CustomerConfirmedPayment ? DateTime.UtcNow : null,
            CustomerPhone = (request.CustomerPhone ?? string.Empty).Trim()
        };

        _db.Payments.Add(payment);

        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            throw ApiException.Conflict(
                "This transaction ID has already been used or a payment already exists for this order.");
        }

        return Map(payment, order, user);
    }

    public async Task<PaymentDto> GetPaymentAsync(Guid paymentId, Guid userId, bool isAdmin, CancellationToken ct = default)
    {
        var payment = await LoadWithRelations().FirstOrDefaultAsync(p => p.Id == paymentId, ct)
                      ?? throw ApiException.NotFound("Payment not found.");

        if (!isAdmin && payment.UserId != userId)
        {
            throw ApiException.Forbidden("You are not allowed to view this payment.");
        }

        return Map(payment, payment.Order, payment.User);
    }

    public async Task<IReadOnlyList<PaymentDto>> GetMyPaymentsAsync(Guid userId, CancellationToken ct = default)
    {
        var payments = await LoadWithRelations()
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.SubmittedAt)
            .ToListAsync(ct);

        return payments.Select(p => Map(p, p.Order, p.User)).ToList();
    }

    public async Task<PagedResult<PaymentDto>> GetAdminPaymentsAsync(
        PaymentStatus? status,
        string? search,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = LoadWithRelations();

        if (status.HasValue)
        {
            query = query.Where(p => p.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(p =>
                p.UPITransactionId.ToLower().Contains(term) ||
                p.Order.OrderNumber.ToLower().Contains(term) ||
                p.User.Email.ToLower().Contains(term) ||
                p.User.Name.ToLower().Contains(term) ||
                p.Product.Name.ToLower().Contains(term));
        }

        var total = await query.CountAsync(ct);
        var payments = await query
            .OrderByDescending(p => p.SubmittedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return new PagedResult<PaymentDto>
        {
            Items = payments.Select(p => Map(p, p.Order, p.User)).ToList(),
            Page = page,
            PageSize = pageSize,
            TotalCount = total
        };
    }

    public async Task<IReadOnlyList<PaymentDto>> GetPendingPaymentsAsync(CancellationToken ct = default)
    {
        var payments = await LoadWithRelations()
            .Where(p => p.Status == PaymentStatus.Pending)
            .OrderBy(p => p.SubmittedAt)
            .ToListAsync(ct);

        return payments.Select(p => Map(p, p.Order, p.User)).ToList();
    }

    public async Task<PaymentDto> ApproveAsync(
        Guid paymentId,
        Guid adminId,
        ApprovePaymentRequest request,
        CancellationToken ct = default)
    {
        var payment = await LoadWithRelations().FirstOrDefaultAsync(p => p.Id == paymentId, ct)
                      ?? throw ApiException.NotFound("Payment not found.");

        if (payment.Status != PaymentStatus.Pending)
        {
            throw ApiException.Conflict(
                payment.Status == PaymentStatus.Paid
                    ? "This payment has already been approved."
                    : "This payment has already been rejected.");
        }

        var now = DateTime.UtcNow;
        payment.Status = PaymentStatus.Paid;
        payment.VerifiedAt = now;
        payment.VerifiedBy = adminId;
        payment.AdminRemarks = TrimRemarks(request.AdminRemarks);

        payment.Order.Status = OrderStatus.Paid;
        payment.Order.UpdatedAt = now;

        var access = await _db.ProductAccesses
            .FirstOrDefaultAsync(a => a.UserId == payment.UserId && a.ProductId == payment.ProductId, ct);

        if (access is null)
        {
            access = new ProductAccess
            {
                UserId = payment.UserId,
                ProductId = payment.ProductId,
                OrderId = payment.OrderId,
                AccessStatus = AccessStatus.Active,
                GrantedAt = now
            };
            _db.ProductAccesses.Add(access);
        }
        else
        {
            access.OrderId = payment.OrderId;
            access.AccessStatus = AccessStatus.Active;
            access.GrantedAt = now;
            access.RevokedAt = null;
        }

        await _db.SaveChangesAsync(ct);
        return Map(payment, payment.Order, payment.User);
    }

    public async Task<PaymentDto> RejectAsync(
        Guid paymentId,
        Guid adminId,
        RejectPaymentRequest request,
        CancellationToken ct = default)
    {
        var payment = await LoadWithRelations().FirstOrDefaultAsync(p => p.Id == paymentId, ct)
                      ?? throw ApiException.NotFound("Payment not found.");

        if (payment.Status != PaymentStatus.Pending)
        {
            throw ApiException.Conflict(
                payment.Status == PaymentStatus.Paid
                    ? "This payment has already been approved."
                    : "This payment has already been rejected.");
        }

        var now = DateTime.UtcNow;
        payment.Status = PaymentStatus.Rejected;
        payment.VerifiedAt = now;
        payment.VerifiedBy = adminId;
        payment.AdminRemarks = TrimRemarks(request.AdminRemarks);

        payment.Order.Status = OrderStatus.Rejected;
        payment.Order.UpdatedAt = now;

        var access = await _db.ProductAccesses
            .FirstOrDefaultAsync(a => a.UserId == payment.UserId && a.ProductId == payment.ProductId, ct);

        if (access is not null && access.AccessStatus == AccessStatus.Active)
        {
            access.AccessStatus = AccessStatus.Revoked;
            access.RevokedAt = now;
        }

        await _db.SaveChangesAsync(ct);
        return Map(payment, payment.Order, payment.User);
    }

    private IQueryable<Payment> LoadWithRelations() =>
        _db.Payments
            .Include(p => p.Order)
            .Include(p => p.User)
            .Include(p => p.Product);

    private static string? TrimRemarks(string? remarks) =>
        string.IsNullOrWhiteSpace(remarks) ? null : remarks.Trim();

    private static PaymentDto Map(Payment payment, Order order, User user) =>
        new(
            payment.Id,
            payment.OrderId,
            order.OrderNumber,
            payment.ProductId,
            payment.Product.Name,
            payment.UserId,
            user.Name,
            user.Email,
            payment.Amount,
            payment.UPITransactionId,
            payment.Status.ToString(),
            payment.SubmittedAt,
            payment.VerifiedAt,
            payment.VerifiedBy,
            payment.AdminRemarks,
            payment.CustomerConfirmedPayment,
            payment.CustomerConfirmedAt,
            payment.CustomerPhone);
}
