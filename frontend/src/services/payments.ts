import { api } from './api';
import type { Payment } from '../types';

export const paymentService = {
  async submit(
    orderId: string,
    upiTransactionId: string,
    customerConfirmedPayment: boolean,
  ): Promise<Payment> {
    const { data } = await api.post<Payment>('/api/payments/submit', {
      orderId,
      upiTransactionId,
      customerConfirmedPayment,
    });
    return data;
  },

  async getMine(): Promise<Payment[]> {
    const { data } = await api.get<Payment[]>('/api/payments/my');
    return data;
  },

  async get(id: string): Promise<Payment> {
    const { data } = await api.get<Payment>(`/api/payments/${id}`);
    return data;
  },
};
