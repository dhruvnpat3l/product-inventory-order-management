import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { Category } from '../../types';

export interface CategoryPayload {
  name: string;
  description: string;
}

export const useCreateCategory = (onSuccess?: (category: Category) => void) => {
  const axiosWithAuth = useAxiosWithAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CategoryPayload): Promise<Category> => {
      try {
        const res = await axiosWithAuth.post<Category>('/categories/', payload);
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to create category.'));
        throw err;
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Category created!');
      onSuccess?.(data);
    },
  });
};
