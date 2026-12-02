import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { Product } from '../../types';

export const useCreateProduct = (onSuccess?: (product: Product) => void) => {
  const axiosWithAuth = useAxiosWithAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData: FormData): Promise<Product> => {
      try {
        const res = await axiosWithAuth.post<Product>('/products/', formData);
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to create product.'));
        throw err;
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success('Product created successfully!');
      onSuccess?.(data);
    },
  });
};
