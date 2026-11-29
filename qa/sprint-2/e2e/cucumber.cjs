module.exports = {
  default: {
    paths: ['sprint-2/e2e/features/**/*.feature'],
    import: [
      'sprint-2/e2e/features/support/**/*.mjs',
      'sprint-2/e2e/features/step_definitions/**/*.mjs',
    ],
    language: 'es',
    format: [
      'progress',
      'json:sprint-2/reports/e2e/cucumber-report.json',
      'html:sprint-2/reports/e2e/cucumber-report.html',
      'junit:sprint-2/reports/e2e/cucumber-junit.xml',
    ],
  },
};
