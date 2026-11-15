using DigitalProductPlatform.Api.Data;
using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DigitalProductPlatform.Api.Services;

public interface IOrderService
{
    Task<OrderDto> CreateAsync(Guid userId, CreateOrderRequest request, CancellationToken ct = default);
    Task<IReadOnlyList<OrderDto>> GetMyOrdersAsync(Guid userId, CancellationToken ct = default);
    Task<OrderDto> GetOrderAsync(Guid orderId, Guid userId, bool isAdmin, CancellationToken ct = default);
    Task<PagedResult<AdminOrderDto>> GetAdminOrdersAsync(OrderStatus? status, string? search, int page, int pageSize, CancellationToken ct = default);
}

public class OrderService : IOrderService
{
    private readonly AppDbContext _db;

    public OrderService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<OrderDto> CreateAsync(Guid userId, CreateOrderRequest request, CancellationToken ct = default)
    {
        var product = await _db.Products.FirstOrDefaultAsync(
            p => p.Id == request.ProductId && p.Status == ProductStatus.Published, ct)
            ?? throw ApiException.NotFound("Product not found or not available.");

        var ownsProduct = await _db.ProductAccesses.AsNoTracking()
            .AnyAsync(a => a.UserId == userId && a.ProductId == product.Id && a.AccessStatus == AccessStatus.Active, ct);

        if (ownsProduct)
        {
            throw ApiException.Conflict("You already own this product. Open your dashboard to read it.");
        }

        var pendingOrder = await _db.Orders
            .Include(o => o.Payment)
            .Where(o => o.UserId == userId && o.ProductId == product.Id && o.Status == OrderStatus.Pending)
            .OrderByDescending(o => o.CreatedAt)
            .FirstOrDefaultAsync(ct);

        if (pendingOrder is not null &&
            (pendingOrder.Payment is null || pendingOrder.Payment.Status == PaymentStatus.Pending))
        {
            return await BuildOrderDtoAsync(pendingOrder.Id, userId, ct);
        }

        var order = new Order
        {
            OrderNumber = OrderNumberGenerator.Generate(),
            UserId = userId,
            ProductId = product.Id,
            Amount = product.Price,
            Status = OrderStatus.Pending,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Orders.Add(order);

        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            throw ApiException.Conflict("We could not create your order. Please try again.");
        }

        return await BuildOrderDtoAsync(order.Id, userId, ct);
    }

    public async Task<IReadOnlyList<OrderDto>> GetMyOrdersAsync(Guid userId, CancellationToken ct = default)
    {
        var orders = await _db.Orders.AsNoTracking()
            .Include(o => o.Product)
            .Include(o => o.Payment)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(ct);

        var accesses = await _db.ProductAccesses.AsNoTracking()
            .Where(a => a.UserId == userId)
            .ToDictionaryAsync(a => a.ProductId, a => a.AccessStatus, ct);

        return orders.Select(o => Map(
            o,
            accesses.TryGetValue(o.ProductId, out var accessStatus) ? accessStatus.ToString() : null)).ToList();
    }

    public async Task<OrderDto> GetOrderAsync(Guid orderId, Guid userId, bool isAdmin, CancellationToken ct = default)
    {
        var order = await _db.Orders.AsNoTracking()
            .Include(o => o.Product)
            .Include(o => o.Payment)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw ApiException.NotFound("Order not found.");

        if (!isAdmin && order.UserId != userId)
        {
            throw ApiException.Forbidden("You are not allowed to view this order.");
        }

        var access = await _db.ProductAccesses.AsNoTracking()
            .FirstOrDefaultAsync(a => a.UserId == order.UserId && a.ProductId == order.ProductId, ct);

        return Map(order, access?.AccessStatus.ToString());
    }

    public async Task<PagedResult<AdminOrderDto>> GetAdminOrdersAsync(
        OrderStatus? status,
        string? search,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.Orders.AsNoTracking()
            .Include(o => o.Product)
            .Include(o => o.Payment)
            .Include(o => o.User)
            .AsQueryable();

        if (status.HasValue)
        {
            query = query.Where(o => o.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(o =>
                o.OrderNumber.ToLower().Contains(term) ||
                o.User.Email.ToLower().Contains(term) ||
                o.User.Name.ToLower().Contains(term) ||
                o.Product.Name.ToLower().Contains(term));
        }

        var total = await query.CountAsync(ct);
        var orders = await query
            .OrderByDescending(o => o.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        var items = orders.Select(o => new AdminOrderDto(
            o.Id,
            o.OrderNumber,
            o.ProductId,
            o.Product.Name,
            BuildCoverUrl(o.Product),
            o.Amount,
            o.Status.ToString(),
            o.CreatedAt,
            o.Payment is null
                ? null
                : new PaymentSummaryDto(
                    o.Payment.Id,
                    o.Payment.Status.ToString(),
                    o.Payment.UPITransactionId,
                    o.Payment.Amount,
                    o.Payment.SubmittedAt,
                    o.Payment.VerifiedAt,
                    o.Payment.AdminRemarks),
            null,
            o.UserId,
            o.User.Name,
            o.User.Email)).ToList();

        return new PagedResult<AdminOrderDto>
        {
            Items = items,
            Page = page,
            PageSize = pageSize,
            TotalCount = total
        };
    }

    private async Task<OrderDto> BuildOrderDtoAsync(Guid orderId, Guid userId, CancellationToken ct)
    {
        var order = await _db.Orders.AsNoTracking()
            .Include(o => o.Product)
            .Include(o => o.Payment)
            .FirstAsync(o => o.Id == orderId, ct);

        var access = await _db.ProductAccesses.AsNoTracking()
            .FirstOrDefaultAsync(a => a.UserId == userId && a.ProductId == order.ProductId, ct);

        return Map(order, access?.AccessStatus.ToString());
    }

    private static OrderDto Map(Order order, string? accessStatus)
    {
        PaymentSummaryDto? payment = null;
        if (order.Payment is not null)
        {
            payment = new PaymentSummaryDto(
                order.Payment.Id,
                order.Payment.Status.ToString(),
                order.Payment.UPITransactionId,
                order.Payment.Amount,
                order.Payment.SubmittedAt,
                order.Payment.VerifiedAt,
                order.Payment.AdminRemarks);
        }

        return new OrderDto(
            order.Id,
            order.OrderNumber,
            order.ProductId,
            order.Product.Name,
            BuildCoverUrl(order.Product),
            order.Amount,
            order.Status.ToString(),
            order.CreatedAt,
            payment,
            accessStatus);
    }

    private static string? BuildCoverUrl(Product product) =>
        string.IsNullOrWhiteSpace(product.CoverImageStorageKey)
            ? null
            : $"/api/products/{product.Id}/cover?v={product.UpdatedAt.Ticks}";
}
