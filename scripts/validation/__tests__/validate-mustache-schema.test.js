/**
 * Tests for validate-mustache-schema.js validation script
 */

const path = require('path');
const fs = require('fs');
const {
	validateRegistryStructure,
	validateRegistryAccuracy,
	validateSchemaMapping,
	runAllValidations,
} = require('../validate-mustache-schema');

describe('validateRegistryStructure', () => {
	test('should detect missing registry', () => {
		const result = validateRegistryStructure(null);
		expect(result.valid).toBe(false);
		expect(result.errors.length).toBeGreaterThan(0);
	});

	test('should validate correct registry structure', () => {
		const registry = {
			summary: {
				totalFiles: 100,
				uniqueVariables: 50,
				filesWithVariables: 30,
				totalOccurrences: 150,
			},
			variables: {
				test_var: {
					name: 'test_var',
					category: 'test',
					files: ['test.php'],
					count: 1,
					usage: [{ file: 'test.php', line: 10 }],
				},
			},
		};

		const result = validateRegistryStructure(registry);
		expect(result.valid).toBe(true);
		expect(result.errors.length).toBe(0);
	});

	test('should detect missing summary fields', () => {
		const registry = {
			variables: { test: {} },
		};

		const result = validateRegistryStructure(registry);
		expect(result.valid).toBe(false);
		expect(result.errors.some(e => e.includes('summary'))).toBe(true);
	});

	test('should detect unused variables (count = 0)', () => {
		const registry = {
			summary: {
				totalFiles: 1,
				uniqueVariables: 1,
				filesWithVariables: 1,
				totalOccurrences: 0,
			},
			variables: {
				unused_var: {
					name: 'unused_var',
					category: 'test',
					files: ['test.php'],
					count: 0,
				},
			},
		};

		const result = validateRegistryStructure(registry);
		expect(result.warnings.some(w => w.includes('unused'))).toBe(true);
	});
});

describe('validateSchemaMapping', () => {
	test('should validate derived variables', () => {
		const registry = {
			summary: { totalFiles: 10, uniqueVariables: 2 },
			variables: {
				namespace: { name: 'namespace', count: 1 },
				year: { name: 'year', count: 1 },
			},
		};

		const result = validateSchemaMapping(registry);
		expect(result.valid).toBe(true);
		expect(result.unmappedVariables.length).toBe(0);
	});

	test('should detect unmapped variables', () => {
		const registry = {
			summary: { totalFiles: 10, uniqueVariables: 1 },
			variables: {
				nonexistent_var: { name: 'nonexistent_var', count: 1 },
			},
		};

		const result = validateSchemaMapping(registry);
		// This will fail because the variable won't be in schema or derived
		expect(result.valid).toBe(false);
		expect(result.unmappedVariables.length).toBeGreaterThan(0);
	});
});

describe('runAllValidations', () => {
	test('should run all validations successfully', () => {
		const result = runAllValidations();
		expect(result).toHaveProperty('status');
		expect(result).toHaveProperty('validations');
		expect(result).toHaveProperty('summary');
		expect(result).toHaveProperty('errors');
		expect(result).toHaveProperty('warnings');
	});

	test('should report summary statistics', () => {
		const result = runAllValidations();
		expect(result.summary).toHaveProperty('totalErrors');
		expect(result.summary).toHaveProperty('totalWarnings');
		expect(result.summary).toHaveProperty('registryUpToDate');
		expect(result.summary).toHaveProperty('schemaInSync');
	});
});
