using System.Net;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using DigitalProductPlatform.Api.Helpers;

namespace DigitalProductPlatform.Api.Services;

public sealed class R2FileStorage : IFileStorage, IDisposable
{
    private readonly IAmazonS3 _client;
    private readonly string _bucket;

    public R2FileStorage(StorageSettings settings)
    {
        if (string.IsNullOrWhiteSpace(settings.AccessKey) ||
            string.IsNullOrWhiteSpace(settings.SecretKey) ||
            string.IsNullOrWhiteSpace(settings.Endpoint) ||
            string.IsNullOrWhiteSpace(settings.Bucket))
        {
            throw new InvalidOperationException(
                "Cloudflare R2 storage requires Storage:AccessKey, Storage:SecretKey, " +
                "Storage:Endpoint and Storage:Bucket to be configured.");
        }

        if (!Uri.TryCreate(settings.Endpoint, UriKind.Absolute, out var endpoint) ||
            endpoint.Scheme != Uri.UriSchemeHttps)
        {
            throw new InvalidOperationException(
                "Storage:Endpoint must be an absolute HTTPS URL, " +
                "for example https://<account-id>.r2.cloudflarestorage.com.");
        }

        _bucket = settings.Bucket;
        _client = new AmazonS3Client(
            new BasicAWSCredentials(settings.AccessKey, settings.SecretKey),
            new AmazonS3Config
            {
                ServiceURL = settings.Endpoint.TrimEnd('/'),
                ForcePathStyle = true,
                AuthenticationRegion = string.IsNullOrWhiteSpace(settings.Region) ? "auto" : settings.Region,
                RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
                ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED
            });
    }

    public async Task<string> SaveAsync(Stream stream, string fileName, string folder, CancellationToken ct = default)
    {
        EnsureSafeFolder(folder);
        var extension = Path.GetExtension(fileName).ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(extension) || extension.Length > 10)
        {
            extension = ".bin";
        }

        var key = $"{folder.Trim('/')}/{Guid.NewGuid():N}{extension}";
        await _client.PutObjectAsync(new PutObjectRequest
        {
            BucketName = _bucket,
            Key = key,
            InputStream = stream,
            ContentType = FileContentTypes.FromKey(key),
            AutoCloseStream = false,
            DisablePayloadSigning = true,
            DisableDefaultChecksumValidation = true
        }, ct);

        return key;
    }

    public async Task<StoredFile?> OpenReadAsync(string storageKey, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
        {
            return null;
        }

        try
        {
            var response = await _client.GetObjectAsync(new GetObjectRequest
            {
                BucketName = _bucket,
                Key = storageKey
            }, ct);

            return new StoredFile(
                response.ResponseStream,
                response.ContentLength,
                response.Headers.ContentType ?? FileContentTypes.FromKey(storageKey));
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == HttpStatusCode.NotFound)
        {
            return null;
        }
    }

    public async Task DeleteAsync(string storageKey, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
        {
            return;
        }

        await _client.DeleteObjectAsync(new DeleteObjectRequest
        {
            BucketName = _bucket,
            Key = storageKey
        }, ct);
    }

    public async Task<bool> ExistsAsync(string storageKey, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
        {
            return false;
        }

        try
        {
            await _client.GetObjectMetadataAsync(new GetObjectMetadataRequest
            {
                BucketName = _bucket,
                Key = storageKey
            }, ct);
            return true;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == HttpStatusCode.NotFound)
        {
            return false;
        }
    }

    public void Dispose() => _client.Dispose();

    private static void EnsureSafeFolder(string folder)
    {
        if (string.IsNullOrWhiteSpace(folder) ||
            folder.Contains("..", StringComparison.Ordinal) ||
            Path.IsPathRooted(folder))
        {
            throw ApiException.BadRequest("Invalid storage folder.");
        }
    }
}
