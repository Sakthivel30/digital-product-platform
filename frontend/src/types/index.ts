export type Role = 'Customer' | 'Admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: User;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export type ProductStatus = 'Draft' | 'Published';

export interface Product {
  id: string;
  name: string;
  description: string;
  whatsIncluded: string;
  benefits: string;
  price: number;
  coverImageUrl: string | null;
  status: ProductStatus;
  hasPdf: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPayload {
  name: string;
  description: string;
  price: number;
  whatsIncluded: string;
  benefits: string;
}

export type OrderStatus = 'Pending' | 'Paid' | 'Rejected' | 'Cancelled';
export type PaymentStatus = 'Pending' | 'Paid' | 'Rejected';
export type AccessStatus = 'Active' | 'Inactive' | 'Revoked' | 'None';

export interface PaymentSummary {
  id: string;
  status: PaymentStatus;
  upiTransactionId: string;
  amount: number;
  submittedAt: string;
  verifiedAt: string | null;
  adminRemarks: string | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  productId: string;
  productName: string;
  coverImageUrl: string | null;
  amount: number;
  status: OrderStatus;
  createdAt: string;
  payment: PaymentSummary | null;
  accessStatus: string | null;
}

export interface AdminOrder extends Order {
  customerId: string;
  customerName: string;
  customerEmail: string;
}

export interface Payment {
  id: string;
  orderId: string;
  orderNumber: string;
  productId: string;
  productName: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  upiTransactionId: string;
  status: PaymentStatus;
  submittedAt: string;
  verifiedAt: string | null;
  verifiedBy: string | null;
  adminRemarks: string | null;
  customerConfirmedPayment: boolean;
  customerConfirmedAt: string | null;
}

export interface PaymentSettings {
  upiId: string;
  qrCodeUrl: string | null;
  isQrConfigured: boolean;
  paymentInstructions: string;
  updatedAt: string;
}

export interface AccessCheck {
  hasAccess: boolean;
  accessStatus: AccessStatus;
  productId: string;
  productName: string;
}

export interface DashboardStats {
  totalProducts: number;
  publishedProducts: number;
  totalCustomers: number;
  totalOrders: number;
  pendingPayments: number;
  approvedPayments: number;
  rejectedPayments: number;
  totalSales: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export type AsyncStatus = 'idle' | 'loading' | 'success' | 'error';
