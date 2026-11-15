using System.Security.Claims;
using DigitalProductPlatform.Api.Models;

namespace DigitalProductPlatform.Api.Helpers;

public static class ClaimsPrincipalExtensions
{
    public static Guid RequireUserId(this ClaimsPrincipal principal)
    {
        var value = principal.FindFirstValue(ClaimTypes.NameIdentifier)
                    ?? principal.FindFirstValue("sub");

        if (!Guid.TryParse(value, out var userId))
        {
            throw ApiException.Unauthorized("Your session is invalid. Please sign in again.");
        }

        return userId;
    }

    public static bool IsAdmin(this ClaimsPrincipal principal) =>
        principal.IsInRole(AppConstants.AdminRole);
}
