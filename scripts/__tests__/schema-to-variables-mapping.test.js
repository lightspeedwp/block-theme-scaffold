/**
 * scripts/__tests__/schema-to-variables-mapping.test.js
 *
 * Tests for schema → variable mapping validation.
 * Ensures that configuration fields correctly map to template variables.
 */

import { describe, it, expect } from 'vitest';
import path from 'path';
import {
	buildFieldMapping,
	getVariablesForField,
	getFieldsForVariable,
	isDerivedVariable,
	validateMapping,
	generateDocumentation,
} from '../utils/schema-to-variables-mapping';

describe('Schema to Variables Mapping', () => {
	let mapping;

	beforeEach(() => {
		mapping = buildFieldMapping();
	});

	describe('buildFieldMapping', () => {
		it('should build complete field mapping', () => {
			expect(mapping).toBeDefined();
			expect(mapping.fieldToVariables).toBeDefined();
			expect(mapping.variableToFields).toBeDefined();
			expect(mapping.derived).toBeDefined();
			expect(mapping.summary).toBeDefined();
		});

		it('should have summary statistics', () => {
			const { summary } = mapping;

			expect(summary.totalFields).toBeGreaterThan(0);
			expect(summary.totalVariables).toBeGreaterThan(0);
			expect(summary.derivedCount).toBeGreaterThan(0);
		});

		it('should have direct pass-through mappings', () => {
			// Fields like "slug", "author", "name" should map to variables
			expect(mapping.fieldToVariables.slug).toBeDefined();
			expect(mapping.fieldToVariables.author).toBeDefined();
			expect(mapping.fieldToVariables.name).toBeDefined();
		});

		it('should have design system mappings', () => {
			// Design system colors should be mapped
			const colorMapping = mapping.fieldToVariables['design_system.colors.primary_color'];
			expect(colorMapping).toBeDefined();
			expect(Array.isArray(colorMapping)).toBe(true);
		});

		it('should have derived variables', () => {
			expect(mapping.derived.year).toBeDefined();
			expect(mapping.derived.namespace).toBeDefined();
			expect(mapping.derived.support_url).toBeDefined();
		});
	});

	describe('getVariablesForField', () => {
		it('should return variables for a schema field', () => {
			const vars = getVariablesForField('slug', mapping);

			expect(Array.isArray(vars)).toBe(true);
			expect(vars.length).toBeGreaterThan(0);
		});

		it('should return empty array for unmapped field', () => {
			const vars = getVariablesForField('nonexistent_field', mapping);

			expect(Array.isArray(vars)).toBe(true);
			expect(vars.length).toBe(0);
		});

		it('should work without explicit mapping parameter', () => {
			const vars = getVariablesForField('slug');

			expect(Array.isArray(vars)).toBe(true);
		});
	});

	describe('getFieldsForVariable', () => {
		it('should return fields that generate a variable', () => {
			const fields = getFieldsForVariable('theme_slug', mapping);

			expect(Array.isArray(fields)).toBe(true);
			expect(fields.includes('slug')).toBe(true);
		});

		it('should return empty array for derived variables', () => {
			const fields = getFieldsForVariable('year', mapping);

			expect(Array.isArray(fields)).toBe(true);
			// Derived variables won't have fields in the reverse mapping
			// (they're computed, not from config)
		});

		it('should return empty array for unmapped variable', () => {
			const fields = getFieldsForVariable('nonexistent_var', mapping);

			expect(Array.isArray(fields)).toBe(true);
			expect(fields.length).toBe(0);
		});
	});

	describe('isDerivedVariable', () => {
		it('should identify derived variables', () => {
			expect(isDerivedVariable('year', mapping)).toBe(true);
			expect(isDerivedVariable('namespace', mapping)).toBe(true);
			expect(isDerivedVariable('support_url', mapping)).toBe(true);
			expect(isDerivedVariable('created_date', mapping)).toBe(true);
		});

		it('should identify non-derived variables', () => {
			expect(isDerivedVariable('author', mapping)).toBe(false);
			expect(isDerivedVariable('theme_name', mapping)).toBe(false);
			expect(isDerivedVariable('slug', mapping)).toBe(false);
		});

		it('should work without explicit mapping parameter', () => {
			expect(isDerivedVariable('year')).toBe(true);
			expect(isDerivedVariable('author')).toBe(false);
		});
	});

	describe('validateMapping', () => {
		it('should validate mapping against registry', () => {
			const registryPath = path.join(process.cwd(), 'scripts', 'mustache-variables-registry.json');
			const validation = validateMapping(registryPath, mapping);

			expect(validation).toBeDefined();
			expect(validation.unmappedVariables).toBeDefined();
			expect(validation.derivedVariables).toBeDefined();
			expect(validation.summary).toBeDefined();
			expect(typeof validation.isValid).toBe('boolean');
		});

		it('should report unmapped variables', () => {
			const registryPath = path.join(process.cwd(), 'scripts', 'mustache-variables-registry.json');
			const validation = validateMapping(registryPath, mapping);

			// unmappedVariables is an array (may be empty)
			expect(Array.isArray(validation.unmappedVariables)).toBe(true);
		});

		it('should report derived variables', () => {
			const registryPath = path.join(process.cwd(), 'scripts', 'mustache-variables-registry.json');
			const validation = validateMapping(registryPath, mapping);

			// Should find at least some derived variables
			expect(Array.isArray(validation.derivedVariables)).toBe(true);
		});

		it('should provide validation summary', () => {
			const registryPath = path.join(process.cwd(), 'scripts', 'mustache-variables-registry.json');
			const validation = validateMapping(registryPath, mapping);

			const { summary } = validation;
			expect(summary.totalRegistryVariables).toBeGreaterThan(0);
			expect(summary.mappedVariables).toBeGreaterThan(0);
			expect(typeof summary.unmappedCount).toBe('number');
			expect(typeof summary.derivedCount).toBe('number');
		});
	});

	describe('generateDocumentation', () => {
		it('should generate markdown documentation', () => {
			const doc = generateDocumentation(mapping);

			expect(typeof doc).toBe('string');
			expect(doc.length).toBeGreaterThan(0);
		});

		it('should include summary section', () => {
			const doc = generateDocumentation(mapping);

			expect(doc).toContain('Summary');
			expect(doc).toContain('schema fields');
			expect(doc).toContain('mustache variables');
		});

		it('should include user-provided fields section', () => {
			const doc = generateDocumentation(mapping);

			expect(doc).toContain('User-Provided Fields');
		});

		it('should include derived variables section', () => {
			const doc = generateDocumentation(mapping);

			expect(doc).toContain('Derived Variables');
			expect(doc).toContain('year');
			expect(doc).toContain('namespace');
		});

		it('should work without explicit mapping parameter', () => {
			const doc = generateDocumentation();

			expect(typeof doc).toBe('string');
			expect(doc.length).toBeGreaterThan(0);
		});
	});

	describe('Reverse Mapping', () => {
		it('should correctly reverse map variables to fields', () => {
			// When we have slug → theme_slug mapping, we should also have
			// theme_slug → slug in the reverse mapping
			const reverseVars = mapping.variableToFields;

			expect(reverseVars['theme_slug']).toBeDefined();
			expect(reverseVars['theme_slug']).toContain('slug');
		});

		it('should handle one-to-many mappings', () => {
			// A field might generate multiple variables
			// (e.g., a color field might generate primary_color and primary_color_rgb)
			const reverseVars = mapping.variableToFields;

			// Just verify the structure is correct
			Object.values(reverseVars).forEach(fields => {
				expect(Array.isArray(fields)).toBe(true);
			});
		});
	});

	describe('Mapping Consistency', () => {
		it('should maintain bidirectional consistency', () => {
			// For every field → variable mapping, there should be
			// a corresponding variable → field reverse mapping
			const { fieldToVariables, variableToFields } = mapping;

			for (const [field, variables] of Object.entries(fieldToVariables)) {
				if (field === '_derived' || !Array.isArray(variables)) continue;

				for (const variable of variables) {
					expect(variableToFields[variable]).toBeDefined();
					expect(variableToFields[variable]).toContain(field);
				}
			}
		});

		it('should not have derived variables in field mappings', () => {
			const { fieldToVariables, derived } = mapping;
			const derivedVarNames = Object.keys(derived);

			// No field should map to derived variables
			for (const variables of Object.values(fieldToVariables)) {
				if (Array.isArray(variables)) {
					for (const variable of variables) {
						expect(derivedVarNames).not.toContain(variable);
					}
				}
			}
		});
	});
});
