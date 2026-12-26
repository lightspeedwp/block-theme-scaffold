/**
 * Vitest configuration for {{theme_name}} block theme.
 *
 * Unit tests for client-side code (blocks, scripts, components).
 * Recommended packages:
 * - @vitest/ui: Interactive test UI
 * - @vitest/coverage-v8: Code coverage
 * - @testing-library/react: React component testing
 * - @testing-library/dom: DOM testing utilities
 * - jsdom: DOM implementation for Node.js
 *
 * @see https://vitest.dev/
 * @see https://wordpress.org/gutenberg/ for block development
 */

import { defineConfig } from 'vitest/config';

export default defineConfig( {
	test: {
		// Use jsdom for DOM simulation in Node.js environment
		environment: 'jsdom',

		// Don't use global test/describe/expect (requires explicit imports)
		globals: false,

		// Test file patterns
		include: [ 'tests/js/**/*.test.js', 'tests/js/**/*.test.jsx' ],

		// Restore mocked modules after each test
		restoreMocks: true,

		// Setup files run before tests
		setupFiles: [],

		// Code coverage configuration
		coverage: {
			enabled: true,
			provider: 'v8',
			include: [ 'src/**/*.{js,jsx}' ],
			exclude: [
				'src/**/*.d.ts',
				'src/**/*.stories.jsx',
			],
			reporter: [ 'text', 'text-summary', 'lcovonly' ],
			reportOnFailure: true,
			// Enforce coverage thresholds to ensure test quality
			thresholds: {
				branches: 70,
				statements: 80,
				functions: 80,
				lines: 80,
			},
		},

		// Test reporters
		reporters: [ 'default' ],

		// Silence console output unless tests fail
		silent: false,

		// Test timeout (in ms)
		testTimeout: 10000,
	},
} );
