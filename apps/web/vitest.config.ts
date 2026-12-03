import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // Testy dat muszą działać tak samo niezależnie od strefy maszyny (CI = UTC).
    env: { TZ: 'UTC' },
  },
});
