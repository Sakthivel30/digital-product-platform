namespace DigitalProductPlatform.Api.Models;

public enum UserRole
{
    Customer = 0,
    Admin = 1
}

public enum ProductStatus
{
    Draft = 0,
    Published = 1,
    Archived = 2
}

public enum OrderStatus
{
    Pending = 0,
    Paid = 1,
    Rejected = 2,
    Cancelled = 3
}

public enum PaymentStatus
{
    Pending = 0,
    Paid = 1,
    Rejected = 2
}

public enum AccessStatus
{
    Inactive = 0,
    Active = 1,
    Revoked = 2
}
