import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { Product } from '../../types';

export interface StockUpdatePayload {
  stock: number;
  low_stock_threshold: number;
}

export const useUpdateStock = (onSuccess?: (product: Product) => void) => {
  const axiosWithAuth = useAxiosWithAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: StockUpdatePayload;
    }): Promise<Product> => {
      try {
        const res = await axiosWithAuth.patch<Product>(`/products/${id}/stock/`, payload);
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to update stock.'));
        throw err;
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success('Stock updated successfully!');
      onSuccess?.(data);
    },
  });
};
