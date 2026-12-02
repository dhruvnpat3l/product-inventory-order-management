import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';

export const useDeleteProduct = (onSuccess?: () => void) => {
  const axiosWithAuth = useAxiosWithAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number): Promise<void> => {
      try {
        await axiosWithAuth.delete(`/products/${id}/`);
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to delete product.'));
        throw err;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      toast.success('Product deleted successfully!');
      onSuccess?.();
    },
  });
};
