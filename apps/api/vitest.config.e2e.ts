import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Test e2e banyak membuat akun; batas throttle auth dilonggarkan di test.
    env: {
      AUTH_REGISTER_LIMIT: '200',
      AUTH_LOGIN_LIMIT: '200',
    },
  },
});
