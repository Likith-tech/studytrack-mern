import axios from 'axios';

/**
 * One shared Axios instance for every API call.
 * - baseURL: "/api" in development (Vite proxies it to port 5000),
 *   or VITE_API_URL when the API is deployed somewhere else.
 * - An interceptor attaches the saved JWT to every request, so
 *   individual components never have to handle the token themselves.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

api.interceptors.request.use((config) => {
  const saved = localStorage.getItem('studytrack-user');
  if (saved) {
    const { token } = JSON.parse(saved);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Turn an Axios error into a readable message for the UI.
export function errorMessage(error) {
  return (
    error.response?.data?.message ||
    'Something went wrong. Please check the server is running and try again.'
  );
}

export default api;
