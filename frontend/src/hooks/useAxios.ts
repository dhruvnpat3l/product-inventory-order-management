import type { AxiosInstance } from 'axios';
import { useAuth } from '../context/AuthContext';

export const useAxiosWithAuth = (): AxiosInstance => {
  const { axiosInstance } = useAuth();
  return axiosInstance;
};

export const useAxiosGuest = (): AxiosInstance => {
  const { axiosInstanceGuest } = useAuth();
  return axiosInstanceGuest;
};
