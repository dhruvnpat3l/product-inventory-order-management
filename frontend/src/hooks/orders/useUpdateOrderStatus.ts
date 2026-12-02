import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { Order, OrderStatus } from '../../types';

export const useUpdateOrderStatus = (onSuccess?: (order: Order) => void) => {
  const axiosWithAuth = useAxiosWithAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: OrderStatus }): Promise<Order> => {
      try {
        const res = await axiosWithAuth.patch<Order>(`/orders/${id}/status/`, { status });
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to update order status.'));
        throw err;
      }
    },
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success(`Order #${order.id} updated to ${order.status}.`);
      onSuccess?.(order);
    },
  });
};
