/**
 * Tests for scan-mustache-variables.js
 *
 * Verifies that the mustache scanner:
 * - Discovers variables in template files
 * - Tracks usage by file and line number
 * - Infers types and categories
 * - Detects registry drift in CI mode
 */

const { describe, it, expect, beforeAll, afterAll } = require('vitest');
const fs = require('fs');
const path = require('path');
const { buildRegistry } = require('../utils/scan-core');

describe('Mustache Variable Scanner', () => {
	const testDir = path.resolve(__dirname, '.test-scanner');
	const registryPath = path.join(testDir, 'test-registry.json');

	beforeAll(() => {
		// Create test directory structure
		fs.mkdirSync(testDir, { recursive: true });
		fs.mkdirSync(path.join(testDir, 'templates'), { recursive: true });
	});

	afterAll(() => {
		// Clean up
		if (fs.existsSync(testDir)) {
			fs.rmSync(testDir, { recursive: true });
		}
	});

	it('discovers mustache variables in template files', () => {
		// Create a template file with variables
		const templateContent = `
			<h1>{{theme_name}}</h1>
			<p>Copyright © {{year}} {{author_name}}</p>
			<a href="{{support_url}}">Support</a>
		`;
		fs.writeFileSync(
			path.join(testDir, 'test.php'),
			templateContent
		);

		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		expect(results.variables).toHaveProperty('theme_name');
		expect(results.variables).toHaveProperty('year');
		expect(results.variables).toHaveProperty('author_name');
		expect(results.variables).toHaveProperty('support_url');
	});

	it('tracks file locations and line numbers', () => {
		const templateContent = `line 1
		line 2 {{my_var}}
		line 3
		line 4 {{my_var}}`;
		fs.writeFileSync(
			path.join(testDir, 'location-test.php'),
			templateContent
		);

		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		const myVar = results.variables['my_var'];
		expect(myVar).toBeDefined();
		expect(myVar.usage).toContainEqual(
			expect.objectContaining({ line: 2 })
		);
		expect(myVar.usage).toContainEqual(
			expect.objectContaining({ line: 4 })
		);
	});

	it('infers variable types from names', () => {
		const templateContent = `
			{{author_email}}
			{{primary_color}}
			{{version}}
			{{is_featured}}
			{{item_ids}}
		`;
		fs.writeFileSync(
			path.join(testDir, 'types.php'),
			templateContent
		);

		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		expect(results.variables.author_email.type).toBe('string');
		expect(results.variables.author_email.format).toBe('email');

		expect(results.variables.primary_color.type).toBe('string');
		expect(results.variables.primary_color.format).toBe('color');

		expect(results.variables.version.type).toBe('string');
		expect(results.variables.version.format).toBe('semver');

		expect(results.variables.is_featured.type).toBe('boolean');

		expect(results.variables.item_ids.type).toBe('array');
	});

	it('categorizes variables by semantic meaning', () => {
		const templateContent = `
			{{theme_slug}}
			{{author_email}}
			{{version}}
			{{primary_color}}
		`;
		fs.writeFileSync(
			path.join(testDir, 'categories.php'),
			templateContent
		);

		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		expect(results.variables.theme_slug.category).toBe('core_identity');
		expect(results.variables.author_email.category).toBe('author_contact');
		expect(results.variables.version.category).toBe('versioning');
		expect(results.variables.primary_color.category).toBe('design_colors');
	});

	it('respects mustache filters when extracting variable names', () => {
		const templateContent = `
			{{upper.my_variable}}
			{{lower.my_variable}}
			{{my_variable|upper}}
		`;
		fs.writeFileSync(
			path.join(testDir, 'filters.php'),
			templateContent
		);

		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		// All three should reference the same variable
		expect(results.variables).toHaveProperty('my_variable');
		expect(results.variables.my_variable.count).toBe(3);
	});

	it('counts variable occurrences correctly', () => {
		const templateContent = `
			First: {{counter}}
			Second: {{counter}}
			Third: {{counter}}
		`;
		fs.writeFileSync(
			path.join(testDir, 'counter.php'),
			templateContent
		);

		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		expect(results.variables.counter.count).toBe(3);
	});

	it('provides summary statistics', () => {
		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		expect(results.summary).toHaveProperty('totalFiles');
		expect(results.summary).toHaveProperty('filesWithVariables');
		expect(results.summary).toHaveProperty('uniqueVariables');
		expect(results.summary).toHaveProperty('totalOccurrences');

		expect(results.summary.totalFiles).toBeGreaterThan(0);
		expect(results.summary.filesWithVariables).toBeGreaterThan(0);
		expect(results.summary.uniqueVariables).toBeGreaterThan(0);
		expect(results.summary.totalOccurrences).toBeGreaterThan(0);
	});

	it('categorizes variables correctly', () => {
		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		expect(results.categories).toBeDefined();
		expect(Object.keys(results.categories).length).toBeGreaterThan(0);

		// Each category should have a count and variables array
		for (const [category, info] of Object.entries(results.categories)) {
			expect(info).toHaveProperty('count');
			expect(info).toHaveProperty('variables');
			expect(info.count).toBe(info.variables.length);
		}
	});

	it('skips excluded directories', () => {
		// Create a file in node_modules (excluded dir)
		fs.mkdirSync(path.join(testDir, 'node_modules'), { recursive: true });
		fs.writeFileSync(
			path.join(testDir, 'node_modules', 'should-be-skipped.php'),
			'{{should_not_find_this}}'
		);

		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		expect(results.variables).not.toHaveProperty('should_not_find_this');
	});

	it('respects file extension filter', () => {
		// Create files with different extensions
		fs.writeFileSync(
			path.join(testDir, 'valid.php'),
			'{{found_in_php}}'
		);
		fs.writeFileSync(
			path.join(testDir, 'invalid.xyz'),
			'{{not_found_in_xyz}}'
		);

		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		expect(results.variables).toHaveProperty('found_in_php');
		expect(results.variables).not.toHaveProperty('not_found_in_xyz');
	});

	it('ignores GitHub Actions expressions', () => {
		const templateContent = 'Regular: {{my_var}}\nGitHub Actions: ${{ env.MY_VAR }}';
		fs.writeFileSync(
			path.join(testDir, 'github-actions.php'),
			templateContent
		);

		const { results } = buildRegistry({
			directories: ['.'],
			rootDir: testDir,
		});

		expect(results.variables).toHaveProperty('my_var');
		expect(results.variables).not.toHaveProperty('env.MY_VAR');
	});

	it('reports variables missing from registry', () => {
		const tempDir = path.join(testDir, 'missing-test');
		fs.mkdirSync(tempDir, { recursive: true });

		// Create a mock registry file with an old variable
		const registryFile = path.join(tempDir, 'scripts', 'mustache-variables-registry.json');
		fs.mkdirSync(path.dirname(registryFile), { recursive: true });
		fs.writeFileSync(
			registryFile,
			JSON.stringify({
				variables: {
					old_variable: { name: 'old_variable' }
				}
			})
		);

		// Create a template with a new variable
		fs.mkdirSync(path.join(tempDir, 'templates'), { recursive: true });
		fs.writeFileSync(
			path.join(tempDir, 'templates', 'new.php'),
			'{{new_variable}}'
		);

		const { results } = buildRegistry({
			directories: ['.', 'templates'],
			rootDir: tempDir,
		});

		// Should report new_variable as missing from registry
		expect(results.missingInRegistry).toContain('new_variable');
		// Should report old_variable as unused in files
		expect(results.unusedInFiles).toContain('old_variable');
	});
});
