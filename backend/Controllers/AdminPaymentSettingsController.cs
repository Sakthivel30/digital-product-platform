using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DigitalProductPlatform.Api.Controllers;

[ApiController]
[Route("api/admin/payment-settings")]
[Authorize(Policy = AppConstants.AdminPolicy)]
public class AdminPaymentSettingsController : ControllerBase
{
    private readonly IPaymentSettingsService _settingsService;
    private readonly ICurrentUserService _currentUser;

    public AdminPaymentSettingsController(
        IPaymentSettingsService settingsService,
        ICurrentUserService currentUser)
    {
        _settingsService = settingsService;
        _currentUser = currentUser;
    }

    [HttpPut]
    public async Task<ActionResult<PaymentSettingsDto>> UpdateSettings(
        UpdatePaymentSettingsRequest request,
        CancellationToken ct)
    {
        var adminId = _currentUser.RequireUserId();
        return Ok(await _settingsService.UpdateAsync(adminId, request, ct));
    }

    [HttpPost("qr")]
    [RequestSizeLimit(16 * 1024 * 1024)]
    public async Task<ActionResult<PaymentSettingsDto>> UploadQr(
        [FromForm] IFormFile file,
        CancellationToken ct)
    {
        if (file is null || file.Length == 0)
        {
            throw ApiException.BadRequest("Please choose a QR code image to upload.");
        }

        var adminId = _currentUser.RequireUserId();
        return Ok(await _settingsService.UploadQrAsync(adminId, file, ct));
    }
}
