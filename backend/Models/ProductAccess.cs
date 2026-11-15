namespace DigitalProductPlatform.Api.Models;

public class ProductAccess
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid ProductId { get; set; }
    public Guid OrderId { get; set; }
    public AccessStatus AccessStatus { get; set; } = AccessStatus.Inactive;
    public DateTime? GrantedAt { get; set; }
    public DateTime? RevokedAt { get; set; }

    public User User { get; set; } = null!;
    public Product Product { get; set; } = null!;
    public Order Order { get; set; } = null!;
}
