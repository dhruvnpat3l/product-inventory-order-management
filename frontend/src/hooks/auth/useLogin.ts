import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosGuest } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { AuthResponse, LoginPayload } from '../../types';

export const useLogin = (onSuccess?: (data: AuthResponse) => void) => {
  const axiosGuest = useAxiosGuest();

  return useMutation({
    mutationFn: async (payload: LoginPayload): Promise<AuthResponse> => {
      try {
        const res = await axiosGuest.post<AuthResponse>('/auth/login/', payload);
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Invalid email or password.'));
        throw err;
      }
    },
    onSuccess: (data) => {
      toast.success(`Welcome back, ${data.user.username}!`);
      onSuccess?.(data);
    },
  });
};
