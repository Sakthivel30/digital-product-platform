using DigitalProductPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DigitalProductPlatform.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db, IConfiguration configuration, ILogger logger, CancellationToken ct = default)
    {
        var legacyArchived = await db.Products
            .Where(p => p.Status == ProductStatus.Archived)
            .ToListAsync(ct);

        if (legacyArchived.Count > 0)
        {
            foreach (var product in legacyArchived)
            {
                product.Status = string.IsNullOrWhiteSpace(product.PdfStorageKey)
                    ? ProductStatus.Draft
                    : ProductStatus.Published;
                product.UpdatedAt = DateTime.UtcNow;
            }

            await db.SaveChangesAsync(ct);
            logger.LogInformation(
                "Converted {Count} archived products to active statuses.",
                legacyArchived.Count);
        }

        var adminEmail = configuration["AdminUser:Email"]?.Trim().ToLowerInvariant();
        var adminPassword = configuration["AdminUser:Password"];
        var adminName = configuration["AdminUser:Name"] ?? "Store Admin";

        if (!string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword))
        {
            var admin = await db.Users.FirstOrDefaultAsync(u => u.Email == adminEmail, ct);
            if (admin is null)
            {
                db.Users.Add(new User
                {
                    Name = adminName,
                    Email = adminEmail,
                    PasswordHash = BCrypt.Net.BCrypt.HashPassword(adminPassword, workFactor: 12),
                    Role = UserRole.Admin,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                });
                await db.SaveChangesAsync(ct);
                logger.LogInformation("Seeded administrator account {Email}.", adminEmail);
            }
            else
            {
                var updated = false;

                if (admin.Role != UserRole.Admin)
                {
                    admin.Role = UserRole.Admin;
                    updated = true;
                }

                if (!admin.IsActive)
                {
                    admin.IsActive = true;
                    updated = true;
                }

                if (string.IsNullOrWhiteSpace(admin.Name))
                {
                    admin.Name = adminName;
                    updated = true;
                }

                if (!PasswordMatches(admin.PasswordHash, adminPassword))
                {
                    admin.PasswordHash = BCrypt.Net.BCrypt.HashPassword(adminPassword, workFactor: 12);
                    updated = true;
                }

                if (updated)
                {
                    admin.UpdatedAt = DateTime.UtcNow;
                    await db.SaveChangesAsync(ct);
                    logger.LogInformation(
                        "Updated administrator account {Email} to the configured Admin role and credentials.",
                        adminEmail);
                }
            }
        }
        else
        {
            logger.LogWarning("Admin user was not seeded because AdminUser:Email/AdminUser:Password is not configured.");
        }

        if (!await db.PaymentSettings.AnyAsync(ct))
        {
            db.PaymentSettings.Add(new PaymentSettings
            {
                Id = 1,
                UPIId = configuration["PaymentSettings:UPIId"] ?? string.Empty,
                PaymentInstructions =
                    "1. Scan the UPI QR code with GPay, PhonePe, Paytm or any UPI app.\n" +
                    "2. Pay the exact order amount shown on the page.\n" +
                    "3. Copy the UPI transaction / reference ID from your payment app.\n" +
                    "4. Paste the transaction ID below and submit it for verification.",
                UpdatedAt = DateTime.UtcNow
            });
            await db.SaveChangesAsync(ct);
        }
    }

    private static bool PasswordMatches(string passwordHash, string password)
    {
        try
        {
            return BCrypt.Net.BCrypt.Verify(password, passwordHash);
        }
        catch (BCrypt.Net.SaltParseException)
        {
            return false;
        }
    }
}
