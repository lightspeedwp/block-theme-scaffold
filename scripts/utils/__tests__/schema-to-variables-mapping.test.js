/**
 * Tests for schema-to-variables-mapping.js
 */

const {
	buildFieldMapping,
	getVariablesForField,
	getFieldsForVariable,
	isDerivedVariable,
	validateMapping,
} = require('../schema-to-variables-mapping');

describe('buildFieldMapping', () => {
	test('should build field mapping successfully', () => {
		const mapping = buildFieldMapping();
		expect(mapping).toHaveProperty('fieldToVariables');
		expect(mapping).toHaveProperty('variableToFields');
		expect(mapping).toHaveProperty('derived');
		expect(mapping).toHaveProperty('summary');
	});

	test('should populate field-to-variables mapping', () => {
		const mapping = buildFieldMapping();
		expect(mapping.fieldToVariables).toHaveProperty('slug');
		expect(mapping.fieldToVariables.slug).toContain('theme_slug');
	});

	test('should build reverse variable-to-fields mapping', () => {
		const mapping = buildFieldMapping();
		expect(mapping.variableToFields).toHaveProperty('theme_slug');
		expect(mapping.variableToFields['theme_slug']).toContain('slug');
	});

	test('should include derived variables', () => {
		const mapping = buildFieldMapping();
		expect(mapping.derived).toHaveProperty('year');
		expect(mapping.derived).toHaveProperty('namespace');
		expect(Object.keys(mapping.derived).length).toBeGreaterThan(0);
	});

	test('should update summary correctly', () => {
		const mapping = buildFieldMapping();
		expect(mapping.summary.totalFields).toBeGreaterThan(0);
		expect(mapping.summary.totalVariables).toBeGreaterThan(0);
		expect(mapping.summary.derivedCount).toBeGreaterThan(0);
	});
});

describe('getVariablesForField', () => {
	test('should get variables for a known field', () => {
		const vars = getVariablesForField('slug');
		expect(vars).toContain('theme_slug');
	});

	test('should return empty array for unknown field', () => {
		const vars = getVariablesForField('nonexistent_field');
		expect(Array.isArray(vars)).toBe(true);
		expect(vars.length).toBe(0);
	});

	test('should work with nested field paths', () => {
		const vars = getVariablesForField('design_system.colors.primary_color');
		expect(vars.length).toBeGreaterThan(0);
	});
});

describe('getFieldsForVariable', () => {
	test('should get fields that generate a variable', () => {
		const fields = getFieldsForVariable('theme_slug');
		expect(fields).toContain('slug');
	});

	test('should return empty array for unknown variable', () => {
		const fields = getFieldsForVariable('nonexistent_var');
		expect(Array.isArray(fields)).toBe(true);
		expect(fields.length).toBe(0);
	});

	test('should return empty for derived variables', () => {
		const fields = getFieldsForVariable('year');
		expect(fields.length).toBe(0);
	});
});

describe('isDerivedVariable', () => {
	test('should identify derived variables correctly', () => {
		expect(isDerivedVariable('year')).toBe(true);
		expect(isDerivedVariable('namespace')).toBe(true);
		expect(isDerivedVariable('date')).toBe(true);
	});

	test('should return false for non-derived variables', () => {
		expect(isDerivedVariable('theme_slug')).toBe(false);
		expect(isDerivedVariable('author')).toBe(false);
	});

	test('should return false for unknown variables', () => {
		expect(isDerivedVariable('totally_unknown_var')).toBe(false);
	});
});

describe('validateMapping', () => {
	test('should validate mapping successfully for real registry', () => {
		const result = validateMapping();
		expect(result).toHaveProperty('unmappedVariables');
		expect(result).toHaveProperty('derivedVariables');
		expect(result).toHaveProperty('summary');
		expect(result).toHaveProperty('isValid');
	});

	test('should report summary statistics', () => {
		const result = validateMapping();
		expect(result.summary).toHaveProperty('totalRegistryVariables');
		expect(result.summary).toHaveProperty('mappedVariables');
		expect(result.summary).toHaveProperty('unmappedCount');
		expect(result.summary).toHaveProperty('derivedCount');
	});

	test('should handle missing registry file gracefully', () => {
		const result = validateMapping('/nonexistent/path/registry.json');
		expect(result).toHaveProperty('isValid');
		expect(result.summary.totalRegistryVariables).toBe(0);
	});
});

describe('Schema to Variables Mapping Integration', () => {
	test('should maintain consistency between field and variable mappings', () => {
		const mapping = buildFieldMapping();

		// For each field → variables mapping, check that reverse mapping exists
		for (const [field, variables] of Object.entries(mapping.fieldToVariables)) {
			if (field === '_derived' || !Array.isArray(variables)) continue;

			for (const variable of variables) {
				const fields = mapping.variableToFields[variable] || [];
				expect(fields).toContain(field);
			}
		}
	});

	test('should maintain derived variable list', () => {
		const mapping = buildFieldMapping();

		// Derived variables should exist and be documented
		expect(Object.keys(mapping.derived).length).toBeGreaterThan(0);

		// All derived variables should have a description
		for (const [varName, description] of Object.entries(mapping.derived)) {
			expect(description).toBeTruthy();
			expect(typeof description).toBe('string');
		}
	});

	test('should provide complete mapping coverage', () => {
		const mapping = buildFieldMapping();
		const validation = validateMapping();

		if (validation.isValid) {
			expect(validation.unmappedVariables.length).toBe(0);
		}
	});
});
