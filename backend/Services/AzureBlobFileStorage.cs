using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using DigitalProductPlatform.Api.Helpers;

namespace DigitalProductPlatform.Api.Services;

public class AzureBlobFileStorage : IFileStorage
{
    private readonly BlobContainerClient _container;
    private readonly SemaphoreSlim _initLock = new(1, 1);
    private bool _initialized;

    public AzureBlobFileStorage(StorageSettings settings)
    {
        if (string.IsNullOrWhiteSpace(settings.ConnectionString) || string.IsNullOrWhiteSpace(settings.Container))
        {
            throw new InvalidOperationException(
                "Azure Blob storage requires Storage:ConnectionString and Storage:Container to be configured.");
        }

        _container = new BlobContainerClient(settings.ConnectionString, settings.Container);
    }

    public async Task<string> SaveAsync(Stream stream, string fileName, string folder, CancellationToken ct = default)
    {
        await EnsureContainerAsync(ct);
        var extension = Path.GetExtension(fileName).ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(extension) || extension.Length > 10)
        {
            extension = ".bin";
        }

        var key = $"{folder.Trim('/')}/{Guid.NewGuid():N}{extension}";
        var contentType = FileContentTypes.FromKey(key);
        var blob = _container.GetBlobClient(key);

        await blob.UploadAsync(stream, new BlobUploadOptions
        {
            HttpHeaders = new BlobHttpHeaders { ContentType = contentType }
        }, ct);

        return key;
    }

    public async Task<StoredFile?> OpenReadAsync(string storageKey, CancellationToken ct = default)
    {
        await EnsureContainerAsync(ct);
        var blob = _container.GetBlobClient(storageKey);
        if (!await blob.ExistsAsync(ct))
        {
            return null;
        }

        var properties = await blob.GetPropertiesAsync(cancellationToken: ct);
        var stream = await blob.OpenReadAsync(new BlobOpenReadOptions(allowModifications: false), ct);
        return new StoredFile(
            stream,
            properties.Value.ContentLength,
            properties.Value.ContentType ?? FileContentTypes.FromKey(storageKey));
    }

    public async Task DeleteAsync(string storageKey, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
        {
            return;
        }

        await EnsureContainerAsync(ct);
        await _container.GetBlobClient(storageKey).DeleteIfExistsAsync(cancellationToken: ct);
    }

    public async Task<bool> ExistsAsync(string storageKey, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
        {
            return false;
        }

        await EnsureContainerAsync(ct);
        return await _container.GetBlobClient(storageKey).ExistsAsync(ct);
    }

    private async Task EnsureContainerAsync(CancellationToken ct)
    {
        if (_initialized)
        {
            return;
        }

        await _initLock.WaitAsync(ct);
        try
        {
            if (!_initialized)
            {
                await _container.CreateIfNotExistsAsync(PublicAccessType.None, cancellationToken: ct);
                _initialized = true;
            }
        }
        finally
        {
            _initLock.Release();
        }
    }
}
