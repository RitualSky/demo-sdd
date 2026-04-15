module.exports = {
  env: {
    browser: true,
    es2022: true,
    node: true
  },
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module'
  },
  rules: {
    'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    'no-undef': 'error',
    'no-console': 'off',
    'eqeqeq': ['error', 'always'],
    'no-var': 'error',
    'prefer-const': 'error',
    'no-magic-numbers': ['warn', {
      ignore: [
        0, 1, -1, 2, 3, 7, 8, 10, 36, 50, 100, 200, 201, 255, 300, 400,
        404, 422, 500, 1024, 3001, 5000, 5173, 9999, 31536000
      ],
      ignoreArrayIndexes: true,
      enforceConst: true
    }]
  },
  ignorePatterns: ['dist/', 'node_modules/', 'coverage/', '*.min.js']
}
