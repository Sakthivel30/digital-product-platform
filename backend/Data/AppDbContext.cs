using DigitalProductPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace DigitalProductPlatform.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<Payment> Payments => Set<Payment>();
    public DbSet<ProductAccess> ProductAccesses => Set<ProductAccess>();
    public DbSet<PaymentSettings> PaymentSettings => Set<PaymentSettings>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasKey(u => u.Id);
            entity.Property(u => u.Name).HasMaxLength(120).IsRequired();
            entity.Property(u => u.Email).HasMaxLength(256).IsRequired();
            entity.Property(u => u.PasswordHash).HasMaxLength(256).IsRequired();
            entity.Property(u => u.Role).HasConversion<string>().HasMaxLength(20).IsRequired();
            entity.HasIndex(u => u.Email).IsUnique();
            entity.HasIndex(u => u.Role);
        });

        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasKey(p => p.Id);
            entity.Property(p => p.Name).HasMaxLength(200).IsRequired();
            entity.Property(p => p.Description).HasMaxLength(5000).IsRequired();
            entity.Property(p => p.WhatsIncluded).HasMaxLength(4000);
            entity.Property(p => p.Benefits).HasMaxLength(4000);
            entity.Property(p => p.Price).HasPrecision(12, 2);
            entity.Property(p => p.Status).HasConversion<string>().HasMaxLength(20).IsRequired();
            entity.Property(p => p.CoverImageStorageKey).HasMaxLength(500);
            entity.Property(p => p.PdfStorageKey).HasMaxLength(500);
            entity.HasIndex(p => p.Status);
            entity.HasIndex(p => p.CreatedAt);
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasKey(o => o.Id);
            entity.Property(o => o.OrderNumber).HasMaxLength(40).IsRequired();
            entity.Property(o => o.Amount).HasPrecision(12, 2);
            entity.Property(o => o.Status).HasConversion<string>().HasMaxLength(20).IsRequired();
            entity.HasIndex(o => o.OrderNumber).IsUnique();
            entity.HasIndex(o => o.UserId);
            entity.HasIndex(o => o.ProductId);
            entity.HasIndex(o => o.Status);
            entity.HasIndex(o => new { o.UserId, o.ProductId });

            entity.HasOne(o => o.User)
                .WithMany(u => u.Orders)
                .HasForeignKey(o => o.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(o => o.Product)
                .WithMany(p => p.Orders)
                .HasForeignKey(o => o.ProductId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.HasKey(p => p.Id);
            entity.Property(p => p.Amount).HasPrecision(12, 2);
            entity.Property(p => p.UPITransactionId).HasMaxLength(64).IsRequired();
            entity.Property(p => p.Status).HasConversion<string>().HasMaxLength(20).IsRequired();
            entity.Property(p => p.AdminRemarks).HasMaxLength(1000);
            entity.Property(p => p.CustomerPhone).HasMaxLength(20);
            entity.HasIndex(p => p.OrderId).IsUnique();
            entity.HasIndex(p => p.UPITransactionId).IsUnique()
                .HasFilter("\"UPITransactionId\" IS NOT NULL");
            entity.HasIndex(p => p.UserId);
            entity.HasIndex(p => p.ProductId);
            entity.HasIndex(p => p.Status);

            entity.HasOne(p => p.Order)
                .WithOne(o => o.Payment)
                .HasForeignKey<Payment>(p => p.OrderId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(p => p.User)
                .WithMany(u => u.Payments)
                .HasForeignKey(p => p.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(p => p.Product)
                .WithMany()
                .HasForeignKey(p => p.ProductId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<ProductAccess>(entity =>
        {
            entity.HasKey(a => a.Id);
            entity.Property(a => a.AccessStatus).HasConversion<string>().HasMaxLength(20).IsRequired();
            entity.HasIndex(a => a.UserId);
            entity.HasIndex(a => a.ProductId);
            entity.HasIndex(a => a.AccessStatus);
            entity.HasIndex(a => new { a.UserId, a.ProductId }).IsUnique();
            entity.HasIndex(a => a.OrderId).IsUnique();

            entity.HasOne(a => a.User)
                .WithMany(u => u.ProductAccesses)
                .HasForeignKey(a => a.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(a => a.Product)
                .WithMany(p => p.Accesses)
                .HasForeignKey(a => a.ProductId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(a => a.Order)
                .WithMany()
                .HasForeignKey(a => a.OrderId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PaymentSettings>(entity =>
        {
            entity.HasKey(s => s.Id);
            entity.Property(s => s.Id).ValueGeneratedNever();
            entity.Property(s => s.UPIId).HasMaxLength(120);
            entity.Property(s => s.QRCodeStoragePath).HasMaxLength(500);
            entity.Property(s => s.PaymentInstructions).HasMaxLength(2000);
        });
    }
}
