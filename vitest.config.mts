/**
 * Vitest Configuration
 *
 * @see https://vitest.dev/config/
 */

import { defineConfig } from 'vitest/config';

export default defineConfig( {
	test: {
		// Test file patterns
		include: [
			'scripts/__tests__/**/*.test.js',
			'scripts/__tests__/**/*.test.ts',
			'scripts/**/*.test.js',
			'scripts/**/*.test.ts',
		],

		// Files to ignore
		exclude: [
			'node_modules',
			'dist',
			'build',
			'vendor',
			'public',
			'output-theme',
			'theme-template',
			'.test-temp',
			'.github',
		],

		// Use Node environment for tooling/scripts (not jsdom)
		environment: 'node',

		// Setup files - set up local storage and mocks
		setupFiles: [ '.github/tests/vitest.setup.js' ],

		// Coverage configuration
		coverage: {
			provider: 'v8',
			include: [ 'scripts/**/*.js' ],
			exclude: [
				'scripts/__tests__/**',
				'node_modules/**',
			],
			reporter: [ 'text', 'text-summary', 'html', 'lcov' ],
		},

		// Globals for test functions
		globals: true,
	},
} );
