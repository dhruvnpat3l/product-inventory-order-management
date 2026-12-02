import { useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { CustomerDashboard } from '../../types';

export const useCustomerDashboard = () => {
  const { user } = useAuth();
  const axiosWithAuth = useAxiosWithAuth();

  return useQuery({
    queryKey: ['customer-dashboard'],
    queryFn: async (): Promise<CustomerDashboard> => {
      try {
        const res = await axiosWithAuth.get<CustomerDashboard>('/customer/dashboard/');
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Failed to load customer dashboard.'));
        throw err;
      }
    },
    enabled: Boolean(user),
    retry: false,
  });
};
