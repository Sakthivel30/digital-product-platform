using DigitalProductPlatform.Api.Data;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace DigitalProductPlatform.Tests;

public class ApiFactory : WebApplicationFactory<Program>
{
    private readonly string _databaseName = $"dpp-tests-{Guid.NewGuid():N}";

    public string StorageRoot { get; } =
        Path.Combine(Path.GetTempPath(), "dpp-test-storage", Guid.NewGuid().ToString("N"));

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:DefaultConnection",
            "Server=localhost\\SQLEXPRESS;Database=unused;Trusted_Connection=True;TrustServerCertificate=True");
        builder.UseSetting("Jwt:Key", "integration-test-jwt-signing-key-0123456789abcdef");
        builder.UseSetting("Jwt:Issuer", "DigitalProductPlatform");
        builder.UseSetting("Jwt:Audience", "DigitalProductPlatformClient");
        builder.UseSetting("Jwt:ExpiryMinutes", "60");
        builder.UseSetting("RateLimiting:Enabled", "false");
        builder.UseSetting("Database:MigrateOnStartup", "false");
        builder.UseSetting("AdminUser:Email", TestConstants.AdminEmail);
        builder.UseSetting("AdminUser:Password", TestConstants.AdminPassword);
        builder.UseSetting("AdminUser:Name", "Test Admin");
        builder.UseSetting("Storage:LocalRoot", StorageRoot);

        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            services.RemoveAll<AppDbContext>();
            services.AddDbContext<AppDbContext>(options =>
                options.UseInMemoryDatabase(_databaseName));

            services.RemoveAll<IFileStorage>();
            services.AddSingleton<IFileStorage>(_ => new LocalFileStorage(
                new StorageSettings { LocalRoot = StorageRoot, MaxImageSizeMb = 5, MaxPdfSizeMb = 30 },
                StorageRoot));
        });
    }
}

public static class TestConstants
{
    public const string AdminEmail = "admin@test.local";
    public const string AdminPassword = "Admin@12345";
    public const string CustomerPassword = "Customer123";

    public static readonly byte[] PdfBytes =
        "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n0\n%%EOF\n"u8.ToArray();

    public static readonly byte[] PngBytes = Convert.FromBase64String(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==");

    public static readonly byte[] TextBytes = "this is not a pdf"u8.ToArray();
}
