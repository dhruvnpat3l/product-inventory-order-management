import axios from 'axios';
import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

/**
 * Factory for the guest (non-auth) Axios instance.
 * Never attaches an Authorization header or triggers 401 refresh logic.
 */
export function createGuestAxios(): AxiosInstance {
  return axios.create({
    baseURL: API_URL,
  });
}

/**
 * Factory for the authenticated Axios instance.
 * Automatically attaches Bearer JWT, queues concurrent 401 refreshes,
 * stores rotated refresh tokens, and invokes onAuthFailure if refresh fails.
 */
export function createAuthAxios(
  guestClient: AxiosInstance,
  onAuthFailure: () => void
): AxiosInstance {
  const client = axios.create({
    baseURL: API_URL,
  });

  client.interceptors.request.use((config) => {
    const access = localStorage.getItem('access_token');
    if (access) {
      config.headers.Authorization = `Bearer ${access}`;
    }
    return config;
  });

  let isRefreshing = false;
  let pendingQueue: Array<{
    resolve: (token: string) => void;
    reject: (err: unknown) => void;
  }> = [];

  const processQueue = (error: unknown, newToken: string | null = null) => {
    pendingQueue.forEach(({ resolve, reject }) => {
      if (error || !newToken) reject(error);
      else resolve(newToken);
    });
    pendingQueue = [];
  };

  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as RetryConfig | undefined;

      if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
        const refresh = localStorage.getItem('refresh_token');
        if (!refresh) {
          onAuthFailure();
          return Promise.reject(error);
        }

        if (isRefreshing) {
          return new Promise<string>((resolve, reject) => {
            pendingQueue.push({ resolve, reject });
          }).then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return client(originalRequest);
          });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          const { data } = await guestClient.post<{ access: string; refresh?: string }>(
            '/auth/refresh/',
            { refresh }
          );
          localStorage.setItem('access_token', data.access);
          if (data.refresh) {
            localStorage.setItem('refresh_token', data.refresh);
          }
          processQueue(null, data.access);
          originalRequest.headers.Authorization = `Bearer ${data.access}`;
          return client(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          onAuthFailure();
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      }

      return Promise.reject(error);
    }
  );

  return client;
}
