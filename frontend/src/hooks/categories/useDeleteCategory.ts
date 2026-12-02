import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';

export const useDeleteCategory = (onSuccess?: () => void) => {
  const axiosWithAuth = useAxiosWithAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number): Promise<void> => {
      try {
        await axiosWithAuth.delete(`/categories/${id}/`);
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to delete category.'));
        throw err;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Category deleted!');
      onSuccess?.();
    },
  });
};
