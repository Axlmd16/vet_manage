import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['src/test/qa/**/*.qa.test.ts'],
    passWithNoTests: true,
    reporters: ['default', 'junit', 'json'],
    outputFile: {
      junit: '../qa/sprint-2/reports/unit-frontend/junit.xml',
      json: '../qa/sprint-2/reports/unit-frontend/results.json',
    },
  },
});
