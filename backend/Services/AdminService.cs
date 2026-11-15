using DigitalProductPlatform.Api.Data;
using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DigitalProductPlatform.Api.Services;

public interface IAdminService
{
    Task<DashboardStatsDto> GetDashboardStatsAsync(CancellationToken ct = default);
    Task<IReadOnlyList<CustomerDto>> GetCustomersAsync(string? search, CancellationToken ct = default);
}

public class AdminService : IAdminService
{
    private readonly AppDbContext _db;

    public AdminService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<DashboardStatsDto> GetDashboardStatsAsync(CancellationToken ct = default)
    {
        var totalProducts = await _db.Products.CountAsync(ct);
        var publishedProducts = await _db.Products.CountAsync(p => p.Status == ProductStatus.Published, ct);
        var totalCustomers = await _db.Users.CountAsync(u => u.Role == UserRole.Customer, ct);
        var totalOrders = await _db.Orders.CountAsync(ct);
        var pendingPayments = await _db.Payments.CountAsync(p => p.Status == PaymentStatus.Pending, ct);
        var approvedPayments = await _db.Payments.CountAsync(p => p.Status == PaymentStatus.Paid, ct);
        var rejectedPayments = await _db.Payments.CountAsync(p => p.Status == PaymentStatus.Rejected, ct);

        var totalSales = await _db.Payments
            .Where(p => p.Status == PaymentStatus.Paid)
            .SumAsync(p => (decimal?)p.Amount, ct) ?? 0m;

        return new DashboardStatsDto(
            totalProducts,
            publishedProducts,
            totalCustomers,
            totalOrders,
            pendingPayments,
            approvedPayments,
            rejectedPayments,
            totalSales);
    }

    public async Task<IReadOnlyList<CustomerDto>> GetCustomersAsync(string? search, CancellationToken ct = default)
    {
        var query = _db.Users.AsNoTracking().Where(u => u.Role == UserRole.Customer);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(u => u.Email.ToLower().Contains(term) || u.Name.ToLower().Contains(term));
        }

        return await query
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new CustomerDto(
                u.Id,
                u.Name,
                u.Email,
                u.IsActive,
                u.CreatedAt,
                u.Orders.Count,
                u.Payments.Where(p => p.Status == PaymentStatus.Paid).Sum(p => (decimal?)p.Amount) ?? 0m))
            .ToListAsync(ct);
    }
}
