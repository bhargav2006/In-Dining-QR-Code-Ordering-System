import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 25000,
});

// Request interceptor to attach staff JWT token when available
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('qr_staff_token') || sessionStorage.getItem('qr_staff_token');
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for consistent error extraction
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    let message = 'An unexpected server error occurred';
    const data = error.response?.data;
    if (data) {
      if (typeof data === 'string') {
        message = data;
      } else if (data.message) {
        message = data.message;
      } else if (data.details && typeof data.details === 'object') {
        const detailMessages = Object.values(data.details).filter(Boolean);
        if (detailMessages.length > 0) {
          message = detailMessages.join('. ');
        }
      } else if (data.error) {
        message = data.error;
      }
    } else if (error.message) {
      message = error.message;
    }

    const enrichedError = new Error(message);
    enrichedError.status = error.response?.status;
    enrichedError.details = data?.details || null;
    return Promise.reject(enrichedError);
  }
);

export default apiClient;

