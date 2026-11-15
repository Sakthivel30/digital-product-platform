import { api } from './api';
import type { Order } from '../types';

export const orderService = {
  async create(productId: string): Promise<Order> {
    const { data } = await api.post<Order>('/api/orders', { productId });
    return data;
  },

  async getMine(): Promise<Order[]> {
    const { data } = await api.get<Order[]>('/api/orders/my-orders');
    return data;
  },

  async get(id: string): Promise<Order> {
    const { data } = await api.get<Order>(`/api/orders/${id}`);
    return data;
  },
};
