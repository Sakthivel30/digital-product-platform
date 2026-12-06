using DigitalProductPlatform.Api.Helpers;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace DigitalProductPlatform.Api.Data;

public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var basePath = FindProjectDirectory();
        var configuration = new ConfigurationBuilder()
            .SetBasePath(basePath)
            .AddJsonFile("appsettings.json", optional: true)
            .AddJsonFile("appsettings.Development.json", optional: true)
            .AddJsonFile("appsettings.Local.json", optional: true)
            .AddEnvironmentVariables()
            .Build();

        var dotEnv = DotEnv.Load(Path.Combine(basePath, ".env.local"));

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

        var connectionString = GetSetting("ConnectionStrings__DefaultConnection")
            ?? GetSetting("DATABASE_URL_UNPOOLED")
            ?? GetSetting("DATABASE_URL")
            ?? configuration.GetConnectionString("DefaultConnection")
            ?? "Host=localhost;Port=5432;Database=digitalproductplatform;Username=postgres;Password=postgres";

        connectionString = PostgresConnectionString.Normalize(connectionString);

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql(connectionString)
            .Options;

        return new AppDbContext(options);
    }

    private static string FindProjectDirectory()
    {
        foreach (var start in new[] { Directory.GetCurrentDirectory(), AppContext.BaseDirectory })
        {
            var directory = new DirectoryInfo(start);
            while (directory is not null)
            {
                if (File.Exists(Path.Combine(directory.FullName, "DigitalProductPlatform.Api.csproj")))
                {
                    return directory.FullName;
                }

                directory = directory.Parent;
            }
        }

        var backendDirectory = Path.Combine(Directory.GetCurrentDirectory(), "backend");
        if (File.Exists(Path.Combine(backendDirectory, "DigitalProductPlatform.Api.csproj")))
        {
            return backendDirectory;
        }

        return Directory.GetCurrentDirectory();
    }
}
