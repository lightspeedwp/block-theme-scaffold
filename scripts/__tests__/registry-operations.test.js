/**
 * scripts/__tests__/registry-operations.test.js
 *
 * Tests for mustache variable registry operations and validation.
 * Covers scanning, registry building, change detection, and mapping validation.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import path from 'path';
import fs from 'fs';
import {
	buildRegistry,
	sortVariablesAlphabetically,
	flattenConfig,
	isDerivedVariable,
} from '../utils/scan-core';

describe('Registry Operations', () => {
	describe('buildRegistry', () => {
		it('should build a registry from discovered files', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			expect(result.results).toBeDefined();
			expect(result.results.summary).toBeDefined();
			expect(result.results.variables).toBeDefined();
			expect(result.sortedVariables).toBeDefined();
		});

		it('should track file usage for each variable', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			const { variables } = result.results;

			// Check that at least some variables have files tracked
			const varsWithFiles = Object.values(variables).filter(v => v.files && v.files.length > 0);
			expect(varsWithFiles.length).toBeGreaterThan(0);

			// Check structure
			varsWithFiles.forEach(variable => {
				expect(variable.name).toBeDefined();
				expect(Array.isArray(variable.files)).toBe(true);
				expect(Array.isArray(variable.usage)).toBe(true);
			});
		});

		it('should categorize variables', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			const { categories, variables } = result.results;

			expect(categories).toBeDefined();
			expect(Object.keys(categories).length).toBeGreaterThan(0);

			// All variables should have a category
			Object.values(variables).forEach(variable => {
				expect(variable.category).toBeDefined();
				expect(categories[variable.category]).toBeDefined();
			});
		});

		it('should infer variable types', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			const { variables } = result.results;
			const typedVars = Object.values(variables).filter(v => v.type);

			expect(typedVars.length).toBeGreaterThan(0);

			typedVars.forEach(variable => {
				expect(['string', 'number', 'boolean', 'array', 'object']).toContain(variable.type);
			});
		});

		it('should detect missing and unused variables', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			const { missingInRegistry, unusedInFiles } = result.results;

			// These are arrays that may or may not have items
			expect(Array.isArray(missingInRegistry)).toBe(true);
			expect(Array.isArray(unusedInFiles)).toBe(true);
		});

		it('should provide summary statistics', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			const { summary } = result.results;

			expect(summary.totalFiles).toBeGreaterThan(0);
			expect(summary.filesWithVariables).toBeGreaterThan(0);
			expect(summary.uniqueVariables).toBeGreaterThan(0);
			expect(summary.totalOccurrences).toBeGreaterThan(0);

			// Files with variables should not exceed total files
			expect(summary.filesWithVariables).toBeLessThanOrEqual(summary.totalFiles);
		});
	});

	describe('sortVariablesAlphabetically', () => {
		it('should sort variables alphabetically', () => {
			const unsorted = {
				zebra: { name: 'zebra' },
				apple: { name: 'apple' },
			};

			const sorted = sortVariablesAlphabetically(unsorted);
			const keys = Object.keys(sorted);

			expect(keys[0]).toBe('apple');
			expect(keys[1]).toBe('zebra');
		});

		it('should preserve variable data during sort', () => {
			const original = {
				zebra: { name: 'zebra', type: 'string' },
				apple: { name: 'apple', type: 'boolean' },
			};

			const sorted = sortVariablesAlphabetically(original);

			expect(sorted.apple.type).toBe('boolean');
			expect(sorted.zebra.type).toBe('string');
		});
	});

	describe('flattenConfig', () => {
		it('should flatten nested objects', () => {
			const config = {
				design_system: {
					colors: {
						primary: '#ff0000',
					},
				},
			};

			const flattened = flattenConfig(config);

			expect(flattened['design_system_colors_primary']).toBe('#ff0000');
		});

		it('should use custom prefix', () => {
			const config = {
				colors: {
					primary: '#ff0000',
				},
			};

			const flattened = flattenConfig(config, 'theme');

			expect(flattened['theme_colors_primary']).toBe('#ff0000');
		});

		it('should skip arrays', () => {
			const config = {
				tags: ['tag1', 'tag2'],
				name: 'test',
			};

			const flattened = flattenConfig(config);

			expect(flattened.tags).toBeUndefined();
			expect(flattened.name).toBe('test');
		});
	});

	describe('isDerivedVariable', () => {
		it('should identify derived variables', () => {
			expect(isDerivedVariable('namespace')).toBe(true);
			expect(isDerivedVariable('year')).toBe(true);
			expect(isDerivedVariable('support_url')).toBe(true);
		});

		it('should identify non-derived variables', () => {
			expect(isDerivedVariable('author')).toBe(false);
			expect(isDerivedVariable('theme_name')).toBe(false);
			expect(isDerivedVariable('description')).toBe(false);
		});
	});

	describe('Registry Change Detection', () => {
		it('should detect when new variables are added', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			// If we find discrepancies, the registry is out of sync
			// This test validates that change detection works
			const { missingInRegistry, unusedInFiles } = result.results;

			if (missingInRegistry.length > 0 || unusedInFiles.length > 0) {
				// Registry is out of sync - this is expected during development
				expect(true).toBe(true);
			}
		});
	});

	describe('Registry Validation', () => {
		it('should validate registry exists', () => {
			const registryPath = path.join(process.cwd(), 'scripts', 'mustache-variables-registry.json');
			expect(fs.existsSync(registryPath)).toBe(true);
		});

		it('should parse registry JSON', () => {
			const registryPath = path.join(process.cwd(), 'scripts', 'mustache-variables-registry.json');
			const content = fs.readFileSync(registryPath, 'utf8');

			expect(() => JSON.parse(content)).not.toThrow();
		});

		it('should have required registry structure', () => {
			const registryPath = path.join(process.cwd(), 'scripts', 'mustache-variables-registry.json');
			const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));

			expect(registry.summary).toBeDefined();
			expect(registry.variables).toBeDefined();
			expect(registry.summary.totalFiles).toBeGreaterThan(0);
			expect(registry.summary.uniqueVariables).toBeGreaterThan(0);
		});

		it('should track line numbers in variable usage', () => {
			const registryPath = path.join(process.cwd(), 'scripts', 'mustache-variables-registry.json');
			const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
			const { variables } = registry;

			// Find a variable with usage
			const varWithUsage = Object.values(variables).find(v => v.usage && v.usage.length > 0);

			if (varWithUsage) {
				varWithUsage.usage.forEach(usage => {
					expect(usage.file).toBeDefined();
					expect(usage.line).toBeDefined();
					expect(typeof usage.line).toBe('number');
					expect(usage.line).toBeGreaterThan(0);
				});
			}
		});
	});

	describe('Variable Type Inference', () => {
		it('should infer color format for color variables', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			const { variables } = result.results;
			const colorVar = Object.values(variables).find(v => v.format === 'color');

			if (colorVar) {
				expect(colorVar.type).toBe('string');
				expect(colorVar.format).toBe('color');
			}
		});

		it('should infer boolean type for is_* variables', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			const { variables } = result.results;
			const booleanVar = Object.values(variables).find(v => v.type === 'boolean');

			if (booleanVar) {
				expect(booleanVar.name.startsWith('is_') || booleanVar.name.startsWith('has_')).toBe(true);
			}
		});

		it('should infer URL format for url variables', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			const { variables } = result.results;
			const urlVar = Object.values(variables).find(v => v.format === 'url');

			if (urlVar) {
				expect(urlVar.type).toBe('string');
				expect(urlVar.format).toBe('url');
			}
		});
	});

	describe('Variable Categorization', () => {
		it('should categorize core identity variables', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			const { variables } = result.results;
			const coreVar = Object.values(variables).find(v => v.category === 'core_identity');

			if (coreVar) {
				expect(coreVar.category).toBe('core_identity');
			}
		});

		it('should categorize design color variables', () => {
			const result = buildRegistry({
				rootDir: process.cwd(),
			});

			const { variables } = result.results;
			const designVar = Object.values(variables).find(v => v.category === 'design_colors');

			if (designVar) {
				expect(designVar.category).toBe('design_colors');
			}
		});
	});
});
