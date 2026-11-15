using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Models;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DigitalProductPlatform.Api.Controllers;

[ApiController]
[Route("api/admin/payments")]
[Authorize(Policy = AppConstants.AdminPolicy)]
public class AdminPaymentsController : ControllerBase
{
    private readonly IPaymentService _paymentService;
    private readonly ICurrentUserService _currentUser;

    public AdminPaymentsController(IPaymentService paymentService, ICurrentUserService currentUser)
    {
        _paymentService = paymentService;
        _currentUser = currentUser;
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<PaymentDto>>> GetPayments(
        [FromQuery] PaymentStatus? status,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        return Ok(await _paymentService.GetAdminPaymentsAsync(status, search, page, pageSize, ct));
    }

    [HttpGet("pending")]
    public async Task<ActionResult<IReadOnlyList<PaymentDto>>> GetPendingPayments(CancellationToken ct)
    {
        return Ok(await _paymentService.GetPendingPaymentsAsync(ct));
    }

    [HttpPost("{id:guid}/approve")]
    public async Task<ActionResult<PaymentDto>> Approve(Guid id, ApprovePaymentRequest request, CancellationToken ct)
    {
        var adminId = _currentUser.RequireUserId();
        return Ok(await _paymentService.ApproveAsync(id, adminId, request, ct));
    }

    [HttpPost("{id:guid}/reject")]
    public async Task<ActionResult<PaymentDto>> Reject(Guid id, RejectPaymentRequest request, CancellationToken ct)
    {
        var adminId = _currentUser.RequireUserId();
        return Ok(await _paymentService.RejectAsync(id, adminId, request, ct));
    }
}
