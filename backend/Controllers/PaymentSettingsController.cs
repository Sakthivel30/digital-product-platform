using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DigitalProductPlatform.Api.Controllers;

[ApiController]
[Route("api/payment-settings")]
[Authorize]
public class PaymentSettingsController : ControllerBase
{
    private readonly IPaymentSettingsService _settingsService;

    public PaymentSettingsController(IPaymentSettingsService settingsService)
    {
        _settingsService = settingsService;
    }

    [HttpGet]
    public async Task<ActionResult<PaymentSettingsDto>> GetSettings(CancellationToken ct)
    {
        return Ok(await _settingsService.GetAsync(ct));
    }

    [HttpGet("qr")]
    public async Task<IActionResult> GetQr(CancellationToken ct)
    {
        var file = await _settingsService.GetQrAsync(ct);
        Response.Headers.CacheControl = "private, max-age=60";
        Response.Headers["X-Content-Type-Options"] = "nosniff";
        return File(file.Content, file.ContentType);
    }
}
