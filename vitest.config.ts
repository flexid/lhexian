import { defineConfig } from 'vitest/config'

// Unit tests for the scripts and the grammar engine. They are plain TypeScript and need no Nuxt runtime.
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'packages/**/*.test.ts'],
    environment: 'node',
  },
})
