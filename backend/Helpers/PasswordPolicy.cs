namespace DigitalProductPlatform.Api.Helpers;

public static class PasswordPolicy
{
    public const int MinimumLength = 8;

    public static bool IsStrong(string password) =>
        password.Length >= MinimumLength &&
        password.Any(char.IsLetter) &&
        password.Any(char.IsDigit);
}
