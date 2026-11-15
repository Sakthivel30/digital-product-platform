using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace DigitalProductPlatform.Api.Controllers;

[ApiController]
[Route("api/payments")]
[Authorize]
public class PaymentsController : ControllerBase
{
    private readonly IPaymentService _paymentService;
    private readonly ICurrentUserService _currentUser;

    public PaymentsController(IPaymentService paymentService, ICurrentUserService currentUser)
    {
        _paymentService = paymentService;
        _currentUser = currentUser;
    }

    [HttpPost("submit")]
    [EnableRateLimiting("auth")]
    public async Task<ActionResult<PaymentDto>> Submit(SubmitPaymentRequest request, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return Ok(await _paymentService.SubmitAsync(userId, request, ct));
    }

    [HttpGet("my")]
    public async Task<ActionResult<IReadOnlyList<PaymentDto>>> GetMyPayments(CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return Ok(await _paymentService.GetMyPaymentsAsync(userId, ct));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<PaymentDto>> GetPayment(Guid id, CancellationToken ct)
    {
        var userId = _currentUser.RequireUserId();
        return Ok(await _paymentService.GetPaymentAsync(id, userId, User.IsAdmin(), ct));
    }
}
