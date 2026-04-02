import axios, { InternalAxiosRequestConfig, AxiosError, AxiosResponse } from 'axios';
import toast from 'react-hot-toast';
import useTaskStore from '../store/taskStore';

const client = axios.create({
  headers: { 'Content-Type': 'application/json' },
});

// Section 9: Settings-driven API base URL from Zustand
client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const state = useTaskStore.getState();
  config.baseURL = state.apiBaseUrl;
  if (state.token) {
    config.headers.Authorization = `Bearer ${state.token}`;
  }
  return config;
});

// Global error handling
client.interceptors.response.use(
  (response: AxiosResponse) => response.data,
  (error: AxiosError<{ message?: string; error?: string }>) => {
    // Section 7: Health check silent error suppression
    if (error.config?.url?.includes('/actuator/health')) {
      return Promise.reject(error);
    }
    
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred';
      
    // Section 7: Toast deduplication using request URL
    const toastId = error.config?.url || 'global-error';
    
    toast.error(message, { id: toastId });
    return Promise.reject(error);
  }
);

export default client;
