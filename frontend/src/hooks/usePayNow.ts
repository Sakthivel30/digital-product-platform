import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/Toast';
import { getApiErrorMessage } from '../services/api';
import { orderService } from '../services/orders';
import { useAuth } from './useAuth';

export function usePayNow() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  return useCallback(
    async (productId: string) => {
      if (!user) {
        showToast('Please sign in to continue payment.', 'info');
        navigate('/login', {
          state: { from: { pathname: `/checkout/${productId}`, search: '?autopay=1' } },
        });
        return;
      }

      try {
        const order = await orderService.create(productId);
        navigate(`/payment/${order.id}`);
      } catch (caught) {
        const message = getApiErrorMessage(caught);
        showToast(message, 'error');
        if (message.toLowerCase().includes('already own')) {
          navigate('/dashboard/products');
        }
      }
    },
    [navigate, showToast, user],
  );
}
