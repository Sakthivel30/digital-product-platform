using System.Security.Cryptography;

namespace DigitalProductPlatform.Api.Helpers;

public static class OrderNumberGenerator
{
    public static string Generate() =>
        $"ORD-{DateTime.UtcNow:yyyyMMdd}-{Convert.ToHexString(RandomNumberGenerator.GetBytes(3))}";
}
