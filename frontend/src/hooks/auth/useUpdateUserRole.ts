import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { User, UserRole } from '../../types';

export const useUpdateUserRole = () => {
  const axiosWithAuth = useAxiosWithAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, role }: { id: number; role: UserRole }): Promise<User> => {
      try {
        const res = await axiosWithAuth.patch<User>(`/auth/users/${id}/role/`, { role });
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to update user role.'));
        throw err;
      }
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(`${updated.username} is now ${updated.role}.`);
    },
  });
};
