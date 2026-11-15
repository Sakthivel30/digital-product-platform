using DigitalProductPlatform.Api.Helpers;

namespace DigitalProductPlatform.Api.Services;

public interface ICurrentUserService
{
    Guid? UserId { get; }
    bool IsAdmin { get; }
    Guid RequireUserId();
}

public class CurrentUserService : ICurrentUserService
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public CurrentUserService(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    public Guid? UserId
    {
        get
        {
            var principal = _httpContextAccessor.HttpContext?.User;
            if (principal?.Identity?.IsAuthenticated != true)
            {
                return null;
            }

            var value = principal.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                        ?? principal.FindFirst("nameid")?.Value
                        ?? principal.FindFirst("sub")?.Value;
            return Guid.TryParse(value, out var id) ? id : null;
        }
    }

    public bool IsAdmin =>
        _httpContextAccessor.HttpContext?.User.IsAdmin() == true;

    public Guid RequireUserId() =>
        _httpContextAccessor.HttpContext?.User.RequireUserId()
        ?? throw ApiException.Unauthorized("Please sign in to continue.");
}
