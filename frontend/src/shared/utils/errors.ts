import type { ApiErrorBody } from '@/shared/contracts';
import axios from 'axios';

export function toMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) return 'Cannot reach the server. Check your connection.';
    return error.response.data?.error?.message ?? 'Something went wrong';
  }
  return 'Something went wrong';
}

export function fieldErrors(error: unknown): Record<string, string> {
  if (!axios.isAxiosError<ApiErrorBody>(error)) return {};
  const details = error.response?.data?.error?.details ?? [];
  return Object.fromEntries(details.map(({ path, message }) => [path, message]));
}
