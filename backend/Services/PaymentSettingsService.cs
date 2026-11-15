using DigitalProductPlatform.Api.Data;
using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DigitalProductPlatform.Api.Services;

public interface IPaymentSettingsService
{
    Task<PaymentSettingsDto> GetAsync(CancellationToken ct = default);
    Task<PaymentSettingsDto> UpdateAsync(Guid adminId, UpdatePaymentSettingsRequest request, CancellationToken ct = default);
    Task<PaymentSettingsDto> UploadQrAsync(Guid adminId, IFormFile file, CancellationToken ct = default);
    Task<StoredFile> GetQrAsync(CancellationToken ct = default);
}

public class PaymentSettingsService : IPaymentSettingsService
{
    private readonly AppDbContext _db;
    private readonly IFileStorage _storage;
    private readonly StorageSettings _storageSettings;

    public PaymentSettingsService(AppDbContext db, IFileStorage storage, IOptions<StorageSettings> storageSettings)
    {
        _db = db;
        _storage = storage;
        _storageSettings = storageSettings.Value;
    }

    public async Task<PaymentSettingsDto> GetAsync(CancellationToken ct = default)
    {
        var settings = await GetOrCreateAsync(ct);
        return Map(settings);
    }

    public async Task<PaymentSettingsDto> UpdateAsync(
        Guid adminId,
        UpdatePaymentSettingsRequest request,
        CancellationToken ct = default)
    {
        var settings = await GetOrCreateAsync(ct);
        settings.UPIId = request.UPIId.Trim();
        settings.PaymentInstructions = request.PaymentInstructions.Trim();
        settings.UpdatedAt = DateTime.UtcNow;
        settings.UpdatedBy = adminId;

        await _db.SaveChangesAsync(ct);
        return Map(settings);
    }

    public async Task<PaymentSettingsDto> UploadQrAsync(Guid adminId, IFormFile file, CancellationToken ct = default)
    {
        var contentType = await FileContentTypes.ValidateImageAsync(
            file, _storageSettings.MaxImageSizeMb * 1024L * 1024L, ct);
        var extension = FileContentTypes.ExtensionForContentType(contentType);

        var settings = await GetOrCreateAsync(ct);

        await using var stream = file.OpenReadStream();
        var key = await _storage.SaveAsync(stream, $"upi-qr{extension}", "payment-settings/qr", ct);
        var oldKey = settings.QRCodeStoragePath;

        try
        {
            settings.QRCodeStoragePath = key;
            settings.UpdatedAt = DateTime.UtcNow;
            settings.UpdatedBy = adminId;
            await _db.SaveChangesAsync(ct);
        }
        catch
        {
            await _storage.DeleteAsync(key, CancellationToken.None);
            throw;
        }

        if (!string.IsNullOrWhiteSpace(oldKey))
        {
            await _storage.DeleteAsync(oldKey, CancellationToken.None);
        }

        return Map(settings);
    }

    public async Task<StoredFile> GetQrAsync(CancellationToken ct = default)
    {
        var settings = await _db.PaymentSettings.AsNoTracking().FirstOrDefaultAsync(ct);
        if (settings is null || string.IsNullOrWhiteSpace(settings.QRCodeStoragePath))
        {
            throw ApiException.NotFound("The UPI QR code has not been configured yet.");
        }

        return await _storage.OpenReadAsync(settings.QRCodeStoragePath, ct)
               ?? throw ApiException.NotFound("The UPI QR code image could not be found.");
    }

    private async Task<PaymentSettings> GetOrCreateAsync(CancellationToken ct)
    {
        var settings = await _db.PaymentSettings.FirstOrDefaultAsync(ct);
        if (settings is not null)
        {
            return settings;
        }

        settings = new PaymentSettings
        {
            Id = 1,
            PaymentInstructions =
                "1. Scan the UPI QR code with GPay, PhonePe, Paytm or any UPI app.\n" +
                "2. Pay the exact order amount shown on the page.\n" +
                "3. Copy the UPI transaction / reference ID.\n" +
                "4. Enter it below and submit for verification.",
            UpdatedAt = DateTime.UtcNow
        };

        _db.PaymentSettings.Add(settings);

        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            _db.Entry(settings).State = EntityState.Detached;
            settings = await _db.PaymentSettings.FirstAsync(ct);
        }

        return settings;
    }

    private static PaymentSettingsDto Map(PaymentSettings settings)
    {
        var hasQr = !string.IsNullOrWhiteSpace(settings.QRCodeStoragePath);
        return new PaymentSettingsDto(
            settings.UPIId,
            hasQr ? $"/api/payment-settings/qr?v={settings.UpdatedAt.Ticks}" : null,
            hasQr,
            settings.PaymentInstructions,
            settings.UpdatedAt);
    }
}
