import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'pagevault.auth.token';
export const USER_STORAGE_KEY = 'pagevault.auth.user';
export const UNAUTHORIZED_EVENT = 'pagevault:unauthorized';

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
export const API_BASE_URL = (configuredBaseUrl || 'http://localhost:5080').replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const hadAuthorization = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && hadAuthorization) {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

export function resolveApiUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

interface ApiErrorBody {
  message?: unknown;
  errors?: Record<string, string[]>;
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        return 'The request timed out. Please try again.';
      }
      return 'Unable to reach the server. Please check your internet connection and try again.';
    }

    const data = error.response.data as ApiErrorBody | undefined;
    if (data && typeof data === 'object') {
      if (typeof data.message === 'string' && data.message.trim()) {
        return data.message;
      }

      if (data.errors && typeof data.errors === 'object') {
        for (const messages of Object.values(data.errors)) {
          if (Array.isArray(messages) && messages.length > 0 && typeof messages[0] === 'string') {
            return messages[0];
          }
        }
      }
    }

    if (error.response.status === 429) {
      return 'Too many requests. Please wait a moment and try again.';
    }

    return `Something went wrong (HTTP ${error.response.status}). Please try again.`;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
}
