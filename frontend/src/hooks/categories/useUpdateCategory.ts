import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { Category } from '../../types';
import type { CategoryPayload } from './useCreateCategory';

export const useUpdateCategory = (onSuccess?: (category: Category) => void) => {
  const axiosWithAuth = useAxiosWithAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: CategoryPayload;
    }): Promise<Category> => {
      try {
        const res = await axiosWithAuth.patch<Category>(`/categories/${id}/`, payload);
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to update category.'));
        throw err;
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Category updated!');
      onSuccess?.(data);
    },
  });
};
