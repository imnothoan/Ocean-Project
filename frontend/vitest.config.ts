import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { 'expo-constants': path.resolve(__dirname, 'tests/stubs/expo-constants.ts') },
  },
});
