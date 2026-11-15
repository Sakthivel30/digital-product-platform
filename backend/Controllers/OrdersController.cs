using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DigitalProductPlatform.Api.Controllers;

[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;
    private readonly ICurrentUserService _currentUser;

    public OrdersController(IOrderService orderService, ICurrentUserService currentUser)
    {
        _orderService = orderService;
        _currentUser = currentUser;
    }

    [HttpPost]
    public async Task<ActionResult<OrderDto>> CreateOrder(CreateOrderRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        var order = await _orderService.CreateAsync(userId, request, ct);
        return CreatedAtAction(nameof(GetOrder), new { id = order.Id }, order);
    }

    [HttpGet("my-orders")]
    public async Task<ActionResult<IReadOnlyList<OrderDto>>> GetMyOrders(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return Ok(await _orderService.GetMyOrdersAsync(userId, ct));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<OrderDto>> GetOrder(Guid id, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return Ok(await _orderService.GetOrderAsync(id, userId, User.IsAdmin(), ct));
    }
}
