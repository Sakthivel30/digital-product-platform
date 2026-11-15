using DigitalProductPlatform.Api.Data;
using DigitalProductPlatform.Api.DTOs;
using DigitalProductPlatform.Api.Helpers;
using DigitalProductPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DigitalProductPlatform.Api.Services;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<UserDto> GetProfileAsync(Guid userId, CancellationToken ct = default);
    Task<UserDto> UpdateProfileAsync(Guid userId, UpdateProfileRequest request, CancellationToken ct = default);
    Task ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken ct = default);
}

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly ITokenService _tokenService;

    public AuthService(AppDbContext db, ITokenService tokenService)
    {
        _db = db;
        _tokenService = tokenService;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var name = request.Name.Trim();
        var email = request.Email.Trim().ToLowerInvariant();

        if (request.Password != request.ConfirmPassword)
        {
            throw ApiException.BadRequest("Passwords do not match.");
        }

        if (!PasswordPolicy.IsStrong(request.Password))
        {
            throw ApiException.BadRequest(
                "Password must be at least 8 characters long and contain both letters and numbers.");
        }

        if (await _db.Users.AnyAsync(u => u.Email == email, ct))
        {
            throw ApiException.Conflict("An account with this email already exists.");
        }

        var user = new User
        {
            Name = name,
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password, workFactor: 12),
            Role = UserRole.Customer,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.Users.Add(user);

        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            throw ApiException.Conflict("An account with this email already exists.");
        }

        return BuildAuthResponse(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            throw ApiException.Unauthorized("Invalid email or password.");
        }

        if (!user.IsActive)
        {
            throw ApiException.Forbidden("This account has been disabled. Please contact support.");
        }

        return BuildAuthResponse(user);
    }

    public async Task<UserDto> GetProfileAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw ApiException.NotFound("Account not found.");

        return MapUser(user);
    }

    public async Task<UserDto> UpdateProfileAsync(Guid userId, UpdateProfileRequest request, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw ApiException.NotFound("Account not found.");

        user.Name = request.Name.Trim();
        user.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return MapUser(user);
    }

    public async Task ChangePasswordAsync(Guid userId, ChangePasswordRequest request, CancellationToken ct = default)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw ApiException.NotFound("Account not found.");

        if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
        {
            throw ApiException.BadRequest("Your current password is incorrect.");
        }

        if (request.NewPassword != request.ConfirmPassword)
        {
            throw ApiException.BadRequest("New passwords do not match.");
        }

        if (!PasswordPolicy.IsStrong(request.NewPassword))
        {
            throw ApiException.BadRequest(
                "Password must be at least 8 characters long and contain both letters and numbers.");
        }

        if (request.NewPassword == request.CurrentPassword)
        {
            throw ApiException.BadRequest("Your new password must be different from the current password.");
        }

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword, workFactor: 12);
        user.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }

    private AuthResponse BuildAuthResponse(User user)
    {
        var (token, expiresAt) = _tokenService.CreateToken(user);
        return new AuthResponse(token, expiresAt, MapUser(user));
    }

    private static UserDto MapUser(User user) =>
        new(user.Id, user.Name, user.Email, user.Role.ToString(), user.IsActive, user.CreatedAt);
}
