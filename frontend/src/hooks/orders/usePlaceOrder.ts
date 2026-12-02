import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { Order } from '../../types';

export interface PlaceOrderPayload {
  items: Array<{ product_id: number; quantity: number }>;
}

export const usePlaceOrder = (onSuccess?: (order: Order) => void) => {
  const axiosWithAuth = useAxiosWithAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: PlaceOrderPayload): Promise<Order> => {
      try {
        const res = await axiosWithAuth.post<Order>('/orders/', payload);
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to place order.'));
        throw err;
      }
    },
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['customer-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success(`Order #${order.id} placed successfully!`);
      onSuccess?.(order);
    },
  });
};
