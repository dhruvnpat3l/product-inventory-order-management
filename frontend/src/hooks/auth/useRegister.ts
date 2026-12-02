import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAxiosGuest } from '../useAxios';
import { getApiErrorMessage } from '../hookTypes';
import type { AuthResponse, RegisterPayload } from '../../types';

export const useRegister = (onSuccess?: (data: AuthResponse) => void) => {
  const axiosGuest = useAxiosGuest();

  return useMutation({
    mutationFn: async (payload: RegisterPayload): Promise<AuthResponse> => {
      try {
        const res = await axiosGuest.post<AuthResponse>('/auth/register/', payload);
        return res.data;
      } catch (err: unknown) {
        toast.error(getApiErrorMessage(err, 'Registration failed.'));
        throw err;
      }
    },
    onSuccess: (data) => {
      toast.success('Account created successfully!');
      onSuccess?.(data);
    },
  });
};
