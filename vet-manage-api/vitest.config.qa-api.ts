import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['test/qa/api/**/*.qa-spec.ts'],
    passWithNoTests: true,
    fileParallelism: false,
    sequence: { concurrent: false },
    testTimeout: 30_000,
    hookTimeout: 60_000,
    reporters: ['default', 'junit', 'json'],
    outputFile: {
      junit: '../qa/sprint-2/reports/api/junit.xml',
      json: '../qa/sprint-2/reports/api/results.json',
    },
  },
});
