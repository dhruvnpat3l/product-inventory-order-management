import { keepPreviousData, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { useAxiosWithAuth } from '../useAxios';
import { getApiErrorMessage, isCanceledError } from '../hookTypes';
import type { Category, PaginatedResponse } from '../../types';

export interface CategoryListParams {
  page?: number;
  search?: string;
}

export const useCategories = (params?: CategoryListParams) => {
  const { user } = useAuth();
  const axiosWithAuth = useAxiosWithAuth();

  const queryParams = params
    ? {
        page: params.page,
        search: params.search || undefined,
      }
    : undefined;

  return useQuery({
    queryKey: queryParams ? ['categories', queryParams] : ['categories', 'all'],
    queryFn: async ({ signal }): Promise<PaginatedResponse<Category>> => {
      try {
        const res = await axiosWithAuth.get<PaginatedResponse<Category>>('/categories/', {
          params: queryParams,
          signal,
        });
        return res.data;
      } catch (err: unknown) {
        if (!isCanceledError(err)) {
          toast.error(getApiErrorMessage(err, 'Failed to fetch categories.'));
        }
        throw err;
      }
    },
    enabled: Boolean(user),
    placeholderData: keepPreviousData,
    retry: false,
  });
};
