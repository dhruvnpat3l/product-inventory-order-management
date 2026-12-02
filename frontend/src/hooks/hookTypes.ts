import axios from 'axios';
import type { AxiosError } from 'axios';

export interface ApiErrorData {
  detail?: string;
  message?: string;
  [key: string]: unknown;
}

export type ApiError = AxiosError<ApiErrorData>;

export function isCanceledError(err: unknown): boolean {
  return axios.isCancel(err);
}

export function getApiError(err: unknown): ApiError | null {
  if (err && typeof err === 'object' && 'isAxiosError' in err) {
    return err as ApiError;
  }
  return null;
}

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  const apiErr = getApiError(err);
  const data = apiErr?.response?.data;
  if (!data) return fallback;
  if (typeof data.detail === 'string') return data.detail;
  if (typeof data.message === 'string') return data.message;
  const firstVal = Object.values(data).flat()[0];
  return typeof firstVal === 'string' ? firstVal : fallback;
}
