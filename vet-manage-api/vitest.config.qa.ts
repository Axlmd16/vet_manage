import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/qa/unit/**/*.qa-spec.ts'],
    passWithNoTests: true,
    reporters: ['default', 'junit', 'json'],
    outputFile: {
      junit: '../qa/sprint-2/reports/unit/junit.xml',
      json: '../qa/sprint-2/reports/unit/results.json',
    },
    coverage: {
      provider: 'v8',
      include: [
        'src/modules/identity/services/update-user.service.ts',
        'src/modules/clients/services/update-client.service.ts',
        'src/modules/clients/services/change-client-status.service.ts',
        'src/modules/pets/services/species/change-species-status.service.ts',
        'src/modules/pets/repositories/species.repository.ts',
        'src/modules/identity/services/role-permissions.service.ts',
        'src/modules/pets/services/breeds/change-breed-status.service.ts',
      ],
      reporter: ['text', 'html', 'json-summary'],
      reportOnFailure: true,
      reportsDirectory: '../qa/sprint-2/reports/coverage',
    },
  },
});
