import { defineConfig } from 'vitest/config';

// Sprint cuya suite se ejecuta (qa/<sprint>/run-unit-api.sh exporta QA_API_SPRINT); por defecto sprint-2.
const sprint = process.env.QA_API_SPRINT ?? 'sprint-2';

export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: [`test/qa/api/${sprint}*.qa-spec.ts`],
    passWithNoTests: true,
    fileParallelism: false,
    sequence: { concurrent: false },
    testTimeout: 30_000,
    hookTimeout: 60_000,
    reporters: ['default', 'junit', 'json'],
    outputFile: {
      junit: `../qa/${sprint}/reports/api/junit.xml`,
      json: `../qa/${sprint}/reports/api/results.json`,
    },
  },
});
