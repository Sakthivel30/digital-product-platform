using DigitalProductPlatform.Api.Helpers;

namespace DigitalProductPlatform.Api.Services;

public static class FileContentTypes
{
    public const string Pdf = "application/pdf";
    public const string Jpeg = "image/jpeg";
    public const string Png = "image/png";
    public const string Webp = "image/webp";

    private static readonly byte[] PdfMagic = "%PDF-"u8.ToArray();
    private static readonly byte[] PngMagic = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };

    public static string FromKey(string key) =>
        Path.GetExtension(key).ToLowerInvariant() switch
        {
            ".pdf" => Pdf,
            ".jpg" or ".jpeg" => Jpeg,
            ".png" => Png,
            ".webp" => Webp,
            _ => "application/octet-stream"
        };

    public static async Task<string> ValidatePdfAsync(IFormFile file, long maxBytes, CancellationToken ct)
    {
        ValidateLength(file, maxBytes, "PDF");
        await using var stream = file.OpenReadStream();
        var header = new byte[Math.Min(8, (int)Math.Min(file.Length, 8))];
        var read = await stream.ReadAsync(header, ct);

        if (read < PdfMagic.Length || !header.AsSpan(0, PdfMagic.Length).SequenceEqual(PdfMagic))
        {
            throw ApiException.BadRequest("The uploaded file is not a valid PDF document.");
        }

        return Pdf;
    }

    public static async Task<string> ValidateImageAsync(IFormFile file, long maxBytes, CancellationToken ct)
    {
        ValidateLength(file, maxBytes, "image");
        await using var stream = file.OpenReadStream();
        var header = new byte[16];
        var read = await stream.ReadAsync(header, ct);
        if (read == 0)
        {
            throw ApiException.BadRequest("The uploaded image is empty.");
        }

        if (read >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
        {
            return Jpeg;
        }

        if (read >= PngMagic.Length && header.AsSpan(0, PngMagic.Length).SequenceEqual(PngMagic))
        {
            return Png;
        }

        if (read >= 12 &&
            header[0] == (byte)'R' && header[1] == (byte)'I' && header[2] == (byte)'F' && header[3] == (byte)'F' &&
            header[8] == (byte)'W' && header[9] == (byte)'E' && header[10] == (byte)'B' && header[11] == (byte)'P')
        {
            return Webp;
        }

        throw ApiException.BadRequest("Only JPG, PNG or WebP images are allowed.");
    }

    public static string ExtensionForContentType(string contentType) =>
        contentType switch
        {
            Pdf => ".pdf",
            Jpeg => ".jpg",
            Png => ".png",
            Webp => ".webp",
            _ => ".bin"
        };

    private static void ValidateLength(IFormFile file, long maxBytes, string kind)
    {
        if (file.Length <= 0)
        {
            throw ApiException.BadRequest($"The uploaded {kind} is empty.");
        }

        if (file.Length > maxBytes)
        {
            var maxMb = Math.Max(1, maxBytes / (1024 * 1024));
            throw ApiException.BadRequest($"The {kind} is too large. Maximum allowed size is {maxMb} MB.");
        }
    }
}
