import axios from 'axios';

// Base axios instance for internal API calls (client-side)
export const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});
