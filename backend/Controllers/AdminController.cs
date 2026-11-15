using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DigitalProductPlatform.Api.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Policy = AppConstants.AdminPolicy)]
public class AdminController : ControllerBase
{
    private readonly IAdminService _adminService;

    public AdminController(IAdminService adminService)
    {
        _adminService = adminService;
    }

    [HttpGet("dashboard/stats")]
    public async Task<ActionResult<DashboardStatsDto>> GetStats(CancellationToken ct)
    {
        return Ok(await _adminService.GetDashboardStatsAsync(ct));
    }

    [HttpGet("customers")]
    public async Task<ActionResult<IReadOnlyList<CustomerDto>>> GetCustomers(
        [FromQuery] string? search,
        CancellationToken ct)
    {
        return Ok(await _adminService.GetCustomersAsync(search, ct));
    }
}
