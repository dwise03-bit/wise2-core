const base = require('./jest.config.js');

module.exports = {
  ...base,
  testRegex: 'hvac-suite/hvac-suite\\.e2e\\.spec\\.ts$',
  testPathIgnorePatterns: ['/node_modules/'],
  moduleNameMapper: {
    ...base.moduleNameMapper,
    '^@shared/prisma$': '<rootDir>/prisma',
    '^@shared/(.*)$': '<rootDir>/$1',
  },
};