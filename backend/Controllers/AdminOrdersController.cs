using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Models;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DigitalProductPlatform.Api.Controllers;

[ApiController]
[Route("api/admin/orders")]
[Authorize(Policy = AppConstants.AdminPolicy)]
public class AdminOrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public AdminOrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<AdminOrderDto>>> GetOrders(
        [FromQuery] OrderStatus? status,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        return Ok(await _orderService.GetAdminOrdersAsync(status, search, page, pageSize, ct));
    }
}
