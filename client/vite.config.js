import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// During development the React app runs on port 5173 and the API on
// port 5000. The proxy forwards /api requests to the API server, so
// the frontend code can simply call "/api/..." with no CORS trouble.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
