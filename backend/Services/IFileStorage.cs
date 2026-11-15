namespace DigitalProductPlatform.Api.Services;

public record StoredFile(Stream Content, long Length, string ContentType);

public interface IFileStorage
{
    Task<string> SaveAsync(Stream stream, string fileName, string folder, CancellationToken ct = default);
    Task<StoredFile?> OpenReadAsync(string storageKey, CancellationToken ct = default);
    Task DeleteAsync(string storageKey, CancellationToken ct = default);
    Task<bool> ExistsAsync(string storageKey, CancellationToken ct = default);
}
