import { api } from './api';
import type { AccessCheck, Product } from '../types';

export const productService = {
  async list(search?: string): Promise<Product[]> {
    const { data } = await api.get<Product[]>('/api/products', {
      params: search?.trim() ? { search: search.trim() } : undefined,
    });
    return data;
  },

  async get(id: string): Promise<Product> {
    const { data } = await api.get<Product>(`/api/products/${id}`);
    return data;
  },

  async checkAccess(id: string): Promise<AccessCheck> {
    const { data } = await api.get<AccessCheck>(`/api/products/${id}/access`);
    return data;
  },

  async getPdfBlob(id: string): Promise<Blob> {
    const { data } = await api.get<Blob>(`/api/products/${id}/pdf`, {
      responseType: 'blob',
      timeout: 60000,
    });
    return data;
  },
};
