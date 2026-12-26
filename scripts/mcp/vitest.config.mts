import { defineConfig } from 'vitest/config';

export default defineConfig( {
	test: {
		environment: 'node',
		globals: true,
		coverage: {
			provider: 'v8',
			reporter: [ 'text', 'json', 'html' ],
			lines: 80,
			functions: 80,
			branches: 80,
			statements: 80,
			include: [ 'scripts/mcp/**/*.mts' ],
			exclude: [ 'scripts/mcp/__tests__/**' ],
		},
	},
} );
