import { keepPreviousData, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage, isCanceledError } from '../hookTypes';
import type { Order, PaginatedResponse } from '../../types';

export interface OrderListParams {
  page?: number;
  search?: string;
  status?: string;
}

export const useOrders = (params: OrderListParams) => {
  const { user } = useAuth();
  const axiosWithAuth = useAxiosWithAuth();

  const cleanParams: Record<string, unknown> = {
    page: params.page,
    search: params.search || undefined,
    status: params.status || undefined,
  };

  return useQuery({
    queryKey: ['orders', cleanParams],
    queryFn: async ({ signal }): Promise<PaginatedResponse<Order>> => {
      try {
        const res = await axiosWithAuth.get<PaginatedResponse<Order>>('/orders/', {
          params: cleanParams,
          signal,
        });
        return res.data;
      } catch (err: unknown) {
        if (!isCanceledError(err)) {
          toast.error(getApiErrorMessage(err, 'Failed to fetch orders.'));
        }
        throw err;
      }
    },
    enabled: Boolean(user),
    placeholderData: keepPreviousData,
    retry: false,
  });
};
