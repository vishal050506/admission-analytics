const path = require('node:path');
const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
  test: {
    root: path.resolve(__dirname, '..'),
    include: ['tests/**/*.vitest.test.js'],
    environment: 'node',
    globals: false,
  },
});
