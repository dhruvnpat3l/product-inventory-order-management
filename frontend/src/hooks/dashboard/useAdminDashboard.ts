import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { AdminDashboard } from '../../types';

export const useAdminDashboard = () => {
  const { user } = useAuth();
  const axiosWithAuth = useAxiosWithAuth();

  return useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async (): Promise<AdminDashboard> => {
      try {
        const res = await axiosWithAuth.get<AdminDashboard>('/admin/dashboard/');
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to load admin dashboard.'));
        throw err;
      }
    },
    enabled: Boolean(user),
    retry: false,
  });
};
