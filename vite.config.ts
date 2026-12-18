import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// Заголовки безопасности для dev-сервера и preview. В продакшене те же
// заголовки и CSP должен выставлять reverse-proxy/static-хостинг: см.
// SECURITY_REVIEW.md и public/_headers.
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
} as const;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:8080';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      headers: { ...securityHeaders },
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
        // Виджет капчи раздаётся API по пути /captcha/widget.js (вне /api).
        '/captcha': {
          target: apiTarget,
          changeOrigin: true,
        },
      },
    },
    preview: {
      headers: { ...securityHeaders },
    },
    build: {
      // Сорс-мапы не публикуем: они раскрывают структуру и логику кода.
      sourcemap: false,
    },
    test: {
      environment: 'jsdom',
      globals: true,
      include: ['src/**/*.test.{ts,tsx}'],
    },
  };
});
