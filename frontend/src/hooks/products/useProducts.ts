import { keepPreviousData, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage, isCanceledError } from '../hookTypes';
import type { PaginatedResponse, Product } from '../../types';

export interface ProductListParams {
  page?: number;
  search?: string;
  category?: string;
  in_stock?: boolean;
  low_stock?: boolean;
  ordering?: string;
}

export const useProducts = (params: ProductListParams) => {
  const { user } = useAuth();
  const axiosWithAuth = useAxiosWithAuth();

  const cleanParams: Record<string, unknown> = {
    page: params.page,
    search: params.search || undefined,
    category: params.category || undefined,
    in_stock: params.in_stock,
    low_stock: params.low_stock,
    ordering: params.ordering || undefined,
  };

  return useQuery({
    queryKey: ['products', cleanParams],
    queryFn: async ({ signal }): Promise<PaginatedResponse<Product>> => {
      try {
        const res = await axiosWithAuth.get<PaginatedResponse<Product>>('/products/', {
          params: cleanParams,
          signal,
        });
        return res.data;
      } catch (err: unknown) {
        if (!isCanceledError(err)) {
          toast.error(getApiErrorMessage(err, 'Failed to fetch products.'));
        }
        throw err;
      }
    },
    enabled: Boolean(user),
    placeholderData: keepPreviousData,
    retry: false,
  });
};
