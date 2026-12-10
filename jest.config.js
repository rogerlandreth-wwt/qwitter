module.exports = {
  testMatch: [
    '<rootDir>/test/jest/**/*.spec.js',
    '<rootDir>/test/jest/**/*.test.js'
  ],
  moduleFileExtensions: ['js', 'json', 'vue'],
  moduleNameMapper: {
    '^~/(.*)$': '<rootDir>/$1',
    '^src/(.*)$': '<rootDir>/src/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^src/boot/firebase$': '<rootDir>/test/jest/__mocks__/firebase.js'
  },
  setupFilesAfterEnv: ['<rootDir>/test/jest/setup.js'],
  testEnvironment: 'jsdom',
  collectCoverage: false,
  collectCoverageFrom: [
    '<rootDir>/src/**/*.vue',
    '<rootDir>/src/**/*.js',
    '!<rootDir>/src/router/**',
    '!<rootDir>/src/boot/**'
  ],
  coverageDirectory: '<rootDir>/test/jest/coverage',
  coverageReporters: ['html', 'text', 'lcov'],
  verbose: true
}
