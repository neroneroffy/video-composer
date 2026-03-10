import axios from 'axios';

const BASE_URL = '/api';

// Default timeout for regular requests (30 seconds)
const DEFAULT_TIMEOUT = 30000;
// Extended timeout for video rendering (10 minutes)
const RENDER_TIMEOUT = 600000;

const request = axios.create({
  baseURL: BASE_URL,
  timeout: DEFAULT_TIMEOUT,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor
request.interceptors.request.use(
  (config) => {
    // Use extended timeout for render endpoint
    if (config.url?.includes('/render')) {
      config.timeout = RENDER_TIMEOUT;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
request.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const message = error.response?.data?.error || error.message || 'Request failed';
    return Promise.reject(new Error(message));
  }
);

export default request;
