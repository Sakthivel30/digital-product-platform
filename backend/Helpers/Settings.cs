namespace DigitalProductPlatform.Api.Helpers;

public class JwtSettings
{
    public string Key { get; set; } = string.Empty;
    public string Issuer { get; set; } = "DigitalProductPlatform";
    public string Audience { get; set; } = "DigitalProductPlatformClient";
    public int ExpiryMinutes { get; set; } = 1440;
}

public class StorageSettings
{
    public string Provider { get; set; } = "Local";
    public string LocalRoot { get; set; } = "App_Data/private";
    public string? ConnectionString { get; set; }
    public string? Container { get; set; }
    public string? AccessKey { get; set; }
    public string? SecretKey { get; set; }
    public string? Endpoint { get; set; }
    public string? Bucket { get; set; }
    public string Region { get; set; } = "auto";
    public int MaxPdfSizeMb { get; set; } = 30;
    public int MaxImageSizeMb { get; set; } = 5;
}

public class AdminUserSettings
{
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string Name { get; set; } = "Store Admin";
}

public class RateLimitSettings
{
    public bool Enabled { get; set; } = true;
    public int PermitLimit { get; set; } = 120;
    public int WindowSeconds { get; set; } = 60;
}
