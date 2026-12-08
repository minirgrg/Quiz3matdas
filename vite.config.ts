import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              debugName: 'application-vendors',
              name(id) {
                if (/[\\/]node_modules[\\/]katex[\\/]/.test(id)) return 'math-typesetting';
                if (
                  /[\\/]node_modules[\\/](mathjs|decimal.js|fraction.js|typed-function)[\\/]/.test(
                    id,
                  )
                )
                  return 'math-engine';
                if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id))
                  return 'react';
                return null;
              },
            },
          ],
        },
      },
    },
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
