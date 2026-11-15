import { api } from './api';
import type {
  AdminOrder,
  Customer,
  DashboardStats,
  OrderStatus,
  PagedResult,
  Payment,
  PaymentStatus,
  Product,
  ProductPayload,
  ProductStatus,
} from '../types';

function toFormData(file: File): FormData {
  const form = new FormData();
  form.append('file', file);
  return form;
}

export const adminService = {
  async getStats(): Promise<DashboardStats> {
    const { data } = await api.get<DashboardStats>('/api/admin/dashboard/stats');
    return data;
  },

  async getProducts(params: { search?: string; status?: ProductStatus }): Promise<Product[]> {
    const { data } = await api.get<Product[]>('/api/admin/products', { params });
    return data;
  },

  async getProduct(id: string): Promise<Product> {
    const { data } = await api.get<Product>(`/api/admin/products/${id}`);
    return data;
  },

  async createProduct(payload: ProductPayload): Promise<Product> {
    const { data } = await api.post<Product>('/api/admin/products', payload);
    return data;
  },

  async updateProduct(id: string, payload: ProductPayload): Promise<Product> {
    const { data } = await api.put<Product>(`/api/admin/products/${id}`, payload);
    return data;
  },

  async archiveProduct(id: string): Promise<void> {
    await api.delete(`/api/admin/products/${id}`);
  },

  async publishProduct(id: string): Promise<Product> {
    const { data } = await api.post<Product>(`/api/admin/products/${id}/publish`);
    return data;
  },

  async unpublishProduct(id: string): Promise<Product> {
    const { data } = await api.post<Product>(`/api/admin/products/${id}/unpublish`);
    return data;
  },

  async uploadPdf(id: string, file: File): Promise<Product> {
    const { data } = await api.post<Product>(
      `/api/admin/products/${id}/upload-pdf`,
      toFormData(file),
      { timeout: 120000 },
    );
    return data;
  },

  async uploadCover(id: string, file: File): Promise<Product> {
    const { data } = await api.post<Product>(
      `/api/admin/products/${id}/upload-cover`,
      toFormData(file),
      { timeout: 60000 },
    );
    return data;
  },

  async getOrders(params: {
    status?: OrderStatus;
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PagedResult<AdminOrder>> {
    const { data } = await api.get<PagedResult<AdminOrder>>('/api/admin/orders', { params });
    return data;
  },

  async getPayments(params: {
    status?: PaymentStatus;
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PagedResult<Payment>> {
    const { data } = await api.get<PagedResult<Payment>>('/api/admin/payments', { params });
    return data;
  },

  async getPendingPayments(): Promise<Payment[]> {
    const { data } = await api.get<Payment[]>('/api/admin/payments/pending');
    return data;
  },

  async approvePayment(id: string, adminRemarks?: string): Promise<Payment> {
    const { data } = await api.post<Payment>(`/api/admin/payments/${id}/approve`, {
      adminRemarks: adminRemarks?.trim() || null,
    });
    return data;
  },

  async rejectPayment(id: string, adminRemarks?: string): Promise<Payment> {
    const { data } = await api.post<Payment>(`/api/admin/payments/${id}/reject`, {
      adminRemarks: adminRemarks?.trim() || null,
    });
    return data;
  },

  async getCustomers(search?: string): Promise<Customer[]> {
    const { data } = await api.get<Customer[]>('/api/admin/customers', {
      params: search?.trim() ? { search: search.trim() } : undefined,
    });
    return data;
  },
};
