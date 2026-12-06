using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using DigitalProductPlatform.Api.Data;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Middleware;
using DigitalProductPlatform.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

if (builder.Environment.IsDevelopment())
{
    builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);
}

builder.WebHost.ConfigureKestrel(options =>
{
    options.AddServerHeader = false;
    options.Limits.MaxRequestBodySize = 64 * 1024 * 1024;
});

var dotEnv = builder.Environment.IsDevelopment()
    ? DotEnv.Load(Path.Combine(builder.Environment.ContentRootPath, ".env.local"))
    : new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);

string? GetSetting(string key)
{
    var environmentValue = Environment.GetEnvironmentVariable(key);
    if (!string.IsNullOrWhiteSpace(environmentValue))
    {
        return environmentValue;
    }

    return dotEnv.TryGetValue(key, out var fileValue) && !string.IsNullOrWhiteSpace(fileValue)
        ? fileValue
        : null;
}

var localSettingsPath = Path.Combine(builder.Environment.ContentRootPath, "appsettings.Local.json");
var hasLocalSettings = File.Exists(localSettingsPath);
var localConnectionString = builder.Configuration.GetConnectionString("DefaultConnection");

var connectionString = GetSetting("ConnectionStrings__DefaultConnection")
    ?? (hasLocalSettings ? localConnectionString : null)
    ?? GetSetting("DATABASE_URL")
    ?? localConnectionString;
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException(
        "No database connection is configured. " +
        "Set ConnectionStrings__DefaultConnection or DATABASE_URL.");
}

connectionString = PostgresConnectionString.Normalize(connectionString);

var migrationConnectionString = GetSetting("DATABASE_URL_UNPOOLED");
if (!string.IsNullOrWhiteSpace(migrationConnectionString))
{
    migrationConnectionString = PostgresConnectionString.Normalize(migrationConnectionString);
}

var jwtSettings = builder.Configuration.GetSection("Jwt").Get<JwtSettings>() ?? new JwtSettings();
if (string.IsNullOrWhiteSpace(jwtSettings.Key) || Encoding.UTF8.GetByteCount(jwtSettings.Key) < 32)
{
    throw new InvalidOperationException(
        "Jwt:Key must be configured with at least 32 bytes. " +
        "Set the Jwt__Key environment variable and never commit production secrets.");
}

if (jwtSettings.ExpiryMinutes <= 0)
{
    jwtSettings.ExpiryMinutes = 1440;
}

var storageSettings = builder.Configuration.GetSection("Storage").Get<StorageSettings>() ?? new StorageSettings();
var rateLimitSettings = builder.Configuration.GetSection("RateLimiting").Get<RateLimitSettings>() ?? new RateLimitSettings();
var rateLimitingEnabled = rateLimitSettings.Enabled;

builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection("Jwt"));
builder.Services.Configure<StorageSettings>(builder.Configuration.GetSection("Storage"));
builder.Services.Configure<AdminUserSettings>(builder.Configuration.GetSection("AdminUser"));
builder.Services.Configure<RateLimitSettings>(builder.Configuration.GetSection("RateLimiting"));

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString, npgsql => npgsql.EnableRetryOnFailure(3)));

if (storageSettings.Provider.Equals("R2", StringComparison.OrdinalIgnoreCase) ||
    storageSettings.Provider.Equals("CloudflareR2", StringComparison.OrdinalIgnoreCase))
{
    builder.Services.AddSingleton<IFileStorage>(_ => new R2FileStorage(storageSettings));
}
else if (storageSettings.Provider.Equals("AzureBlob", StringComparison.OrdinalIgnoreCase) ||
    !string.IsNullOrWhiteSpace(storageSettings.ConnectionString))
{
    builder.Services.AddSingleton<IFileStorage>(_ => new AzureBlobFileStorage(storageSettings));
}
else
{
    var localRoot = storageSettings.LocalRoot;
    if (!Path.IsPathRooted(localRoot))
    {
        localRoot = Path.Combine(builder.Environment.ContentRootPath, localRoot);
    }

    var resolvedRoot = localRoot;
    builder.Services.AddSingleton<IFileStorage>(_ => new LocalFileStorage(storageSettings, resolvedRoot));
}

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();
builder.Services.AddScoped<ITokenService, TokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.AddScoped<IPaymentService, PaymentService>();
builder.Services.AddScoped<IPaymentSettingsService, PaymentSettingsService>();
builder.Services.AddScoped<IAdminService, AdminService>();

builder.Services.AddCors(options =>
{
    var corsSection = builder.Configuration.GetSection("Cors:AllowedOrigins");
    var configuredOrigins = corsSection.Get<string[]>() ?? Array.Empty<string>();
    var scalarOrigins = corsSection.Value;

    var allowedOrigins = configuredOrigins
        .Concat(string.IsNullOrWhiteSpace(scalarOrigins)
            ? Array.Empty<string>()
            : scalarOrigins.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        .Append("https://digital-product-platform.sakthivelrider003.workers.dev")
        .Where(o => !string.IsNullOrWhiteSpace(o))
        .Select(o => o.Trim().TrimEnd('/'))
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToArray();

    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .WithExposedHeaders("Content-Disposition");
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
    {
        if (!rateLimitingEnabled)
        {
            return RateLimitPartition.GetNoLimiter("disabled");
        }

        var ip = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(ip, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = Math.Max(1, rateLimitSettings.PermitLimit),
            Window = TimeSpan.FromSeconds(Math.Max(1, rateLimitSettings.WindowSeconds)),
            QueueLimit = 0,
            AutoReplenishment = true
        });
    });

    options.AddPolicy("auth", context =>
    {
        if (!rateLimitingEnabled)
        {
            return RateLimitPartition.GetNoLimiter("auth-disabled");
        }

        var ip = context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter($"auth:{ip}", _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 10,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
            AutoReplenishment = true
        });
    });

    options.OnRejected = async (context, ct) =>
    {
        if (context.HttpContext.Response.HasStarted)
        {
            return;
        }

        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        context.HttpContext.Response.ContentType = "application/json";
        await context.HttpContext.Response.WriteAsJsonAsync(
            new { message = "Too many requests. Please wait a moment and try again." }, ct);
    };
});

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.RequireHttpsMetadata = builder.Environment.IsProduction();
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtSettings.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(2),
            NameClaimType = "name",
            RoleClaimType = "role"
        };
        options.Events = new JwtBearerEvents
        {
            OnChallenge = async context =>
            {
                context.HandleResponse();
                if (context.Response.HasStarted)
                {
                    return;
                }

                context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                context.Response.ContentType = "application/json";
                await context.Response.WriteAsJsonAsync(new
                {
                    message = "Authentication is required to access this resource."
                });
            },
            OnForbidden = async context =>
            {
                if (context.Response.HasStarted)
                {
                    return;
                }

                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                context.Response.ContentType = "application/json";
                await context.Response.WriteAsJsonAsync(new
                {
                    message = "You do not have permission to perform this action."
                });
            }
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy(AppConstants.AdminPolicy, policy => policy.RequireRole(AppConstants.AdminRole));
});

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

builder.Services.Configure<ApiBehaviorOptions>(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var errors = context.ModelState
            .Where(kv => kv.Value is { Errors.Count: > 0 })
            .ToDictionary(
                kv => kv.Key,
                kv => kv.Value!.Errors
                    .Select(e => string.IsNullOrWhiteSpace(e.ErrorMessage)
                        ? "The request contains an invalid value."
                        : e.ErrorMessage)
                    .ToArray());

        var message = errors.SelectMany(kv => kv.Value).FirstOrDefault() ?? "The request is invalid.";
        return new BadRequestObjectResult(new { message, errors });
    };
});

builder.Services.Configure<FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = 64L * 1024 * 1024;
});

builder.Services.AddResponseCompression(options => options.EnableForHttps = true);
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseMiddleware<SecurityHeadersMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseRouting();
app.UseCors("Frontend");

if (app.Environment.IsProduction())
{
    app.UseHsts();
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();

if (rateLimitingEnabled)
{
    app.UseRateLimiter();
}

app.MapControllers();

app.MapGet("/", () =>
    Results.Ok(new
    {
        message = "Digi Product API is running!",
        status = "Healthy"
    }));

app.MapGet("/health", () => Results.Ok(new { status = "Healthy" }));

app.MapGet("/api/health", () => Results.Ok(new { status = "ok", utc = DateTime.UtcNow }));

await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var migrateOnStartup = app.Configuration.GetValue("Database:MigrateOnStartup", false);

    if (migrateOnStartup && db.Database.IsRelational())
    {
        if (!string.IsNullOrWhiteSpace(migrationConnectionString))
        {
            var migrationOptions = new DbContextOptionsBuilder<AppDbContext>()
                .UseNpgsql(migrationConnectionString, npgsql => npgsql.EnableRetryOnFailure(3))
                .Options;

            await using var migrationDb = new AppDbContext(migrationOptions);
            await migrationDb.Database.MigrateAsync();
        }
        else
        {
            await db.Database.MigrateAsync();
        }
    }

    var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("Startup");
    await DbSeeder.SeedAsync(db, app.Configuration, logger);
}

app.Run();

public partial class Program
{
}
