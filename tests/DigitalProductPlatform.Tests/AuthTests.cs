using System.Net;
using System.Net.Http.Json;
using DigitalProductPlatform.Api.DTOs;

namespace DigitalProductPlatform.Tests;

public class AuthTests : ApiTestBase
{
    [Fact]
    public async Task Register_WithValidData_ReturnsCustomerToken()
    {
        var email = NewEmail();
        var response = await SendAsync(HttpMethod.Post, "/api/auth/register", body: new
        {
            name = "Asha Verma",
            email,
            password = "Password123",
            confirmPassword = "Password123"
        });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var auth = await response.Content.ReadFromJsonAsync<AuthResponse>();
        Assert.NotNull(auth);
        Assert.False(string.IsNullOrWhiteSpace(auth!.Token));
        Assert.Equal("Customer", auth.User.Role);
        Assert.Equal(email, auth.User.Email);

        var me = await SendAsync(HttpMethod.Get, "/api/auth/me", auth.Token);
        Assert.Equal(HttpStatusCode.OK, me.StatusCode);
        var profile = await me.Content.ReadFromJsonAsync<UserDto>();
        Assert.Equal(email, profile!.Email);
    }

    [Fact]
    public async Task Register_DuplicateEmail_ReturnsConflict()
    {
        var email = NewEmail();
        await RegisterCustomerAsync(email);

        var response = await SendAsync(HttpMethod.Post, "/api/auth/register", body: new
        {
            name = "Duplicate",
            email,
            password = "Password123",
            confirmPassword = "Password123"
        });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Register_PasswordMismatch_ReturnsBadRequest()
    {
        var response = await SendAsync(HttpMethod.Post, "/api/auth/register", body: new
        {
            name = "Mismatch",
            email = NewEmail(),
            password = "Password123",
            confirmPassword = "Password124"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_WeakPassword_ReturnsBadRequest()
    {
        var response = await SendAsync(HttpMethod.Post, "/api/auth/register", body: new
        {
            name = "Weak",
            email = NewEmail(),
            password = "abcdefgh",
            confirmPassword = "abcdefgh"
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Login_InvalidPassword_ReturnsUnauthorized()
    {
        var email = NewEmail();
        await RegisterCustomerAsync(email);

        var response = await SendAsync(HttpMethod.Post, "/api/auth/login", body: new
        {
            email,
            password = "WrongPassword123"
        });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Profile_WithoutToken_ReturnsUnauthorized()
    {
        var response = await SendAsync(HttpMethod.Get, "/api/auth/me");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task AdminEndpoint_AsCustomer_ReturnsForbidden()
    {
        var token = await RegisterCustomerAsync();
        var response = await SendAsync(HttpMethod.Get, "/api/admin/dashboard/stats", token);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task AdminEndpoint_AsAdmin_ReturnsOk()
    {
        var token = await GetAdminTokenAsync();
        var response = await SendAsync(HttpMethod.Get, "/api/admin/dashboard/stats", token);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task ChangePassword_WithCorrectCurrentPassword_AllowsNewLogin()
    {
        var email = NewEmail();
        var token = await RegisterCustomerAsync(email);

        var change = await SendAsync(HttpMethod.Post, "/api/auth/change-password", token, new
        {
            currentPassword = TestConstants.CustomerPassword,
            newPassword = "NewPassword456",
            confirmPassword = "NewPassword456"
        });
        Assert.Equal(HttpStatusCode.NoContent, change.StatusCode);

        var oldLogin = await SendAsync(HttpMethod.Post, "/api/auth/login", body: new
        {
            email,
            password = TestConstants.CustomerPassword
        });
        Assert.Equal(HttpStatusCode.Unauthorized, oldLogin.StatusCode);

        var newLogin = await SendAsync(HttpMethod.Post, "/api/auth/login", body: new
        {
            email,
            password = "NewPassword456"
        });
        Assert.Equal(HttpStatusCode.OK, newLogin.StatusCode);
    }
}
