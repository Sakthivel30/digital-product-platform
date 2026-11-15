import { api } from './api';
import type { PaymentSettings } from '../types';

export const paymentSettingsService = {
  async get(): Promise<PaymentSettings> {
    const { data } = await api.get<PaymentSettings>('/api/payment-settings');
    return data;
  },

  async update(payload: { upiId: string; paymentInstructions: string }): Promise<PaymentSettings> {
    const { data } = await api.put<PaymentSettings>('/api/admin/payment-settings', payload);
    return data;
  },

  async uploadQr(file: File): Promise<PaymentSettings> {
    const form = new FormData();
    form.append('file', file);
    const { data } = await api.post<PaymentSettings>('/api/admin/payment-settings/qr', form);
    return data;
  },
};
