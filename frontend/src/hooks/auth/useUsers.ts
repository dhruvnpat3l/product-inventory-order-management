import { keepPreviousData, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { PaginatedResponse, User } from '../../types';

export const useUsers = (page: number) => {
  const { user } = useAuth();
  const axiosWithAuth = useAxiosWithAuth();

  return useQuery({
    queryKey: ['users', page],
    queryFn: async (): Promise<PaginatedResponse<User>> => {
      try {
        const res = await axiosWithAuth.get<PaginatedResponse<User>>('/auth/users/', {
          params: { page },
        });
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to fetch users.'));
        throw err;
      }
    },
    enabled: Boolean(user),
    placeholderData: keepPreviousData,
    retry: false,
  });
};
