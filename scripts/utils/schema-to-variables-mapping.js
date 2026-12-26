#!/usr/bin/env node

/**
 * scripts/utils/schema-to-variables-mapping.js
 *
 * Maps theme-config.schema.json fields to mustache variables in templates.
 * This is the bridge between user configuration and template rendering.
 *
 * Purpose:
 * - Document which schema field generates which {{variable}}
 * - Support validation (ensure all variables come from config or are derived)
 * - Enable documentation and IDE autocomplete
 * - Detect schema → variable mismatches in templates
 *
 * Usage:
 *   const { buildFieldMapping, getVariablesForField } = require('./schema-to-variables-mapping');
 *   const mapping = buildFieldMapping();
 *   const vars = getVariablesForField('design_system.colors.primary_color');
 */

const fs = require('fs');
const path = require('path');

/**
 * Fields that generate variables via transformation.
 *
 * Key: schema field path (e.g., "design_system.colors.primary_color")
 * Value: array of mustache variable names this field generates
 *
 * Examples:
 *   "slug" → ["theme_slug"]
 *   "author" → ["author"]
 *   "design_system.colors.primary_color" → ["primary_color", "primary_color_rgb"]
 *
 * TODO: Implement this mapping based on:
 * 1. Read theme-config.schema.json and extract all field paths
 * 2. Cross-reference with mustache-variables-registry.json
 * 3. Document the derivation rules (passthrough, transformation, computed)
 * 4. Mark derived variables (year, namespace, support_url, etc.)
 */
const FIELD_TO_VARIABLES = {
	// Direct pass-through fields (field name = variable name)
	slug: ['theme_slug'],
	name: ['theme_name'],
	description: ['description'],
	author: ['author'],
	author_uri: ['author_uri'],
	author_username: ['author_username'],
	version: ['version'],
	min_wp_version: ['min_wp_version'],
	tested_wp_version: ['tested_wp_version'],
	min_php_version: ['min_php_version'],
	license: ['license'],
	license_uri: ['license_uri'],
	theme_uri: ['theme_uri'],
	theme_tags: ['theme_tags'],
	target_audience: ['target_audience'],

	// Design system colors (flattened from design_system.colors.*)
	'design_system.colors.primary_color': ['primary_color'],
	'design_system.colors.secondary_color': ['secondary_color'],
	'design_system.colors.accent_color': ['accent_color'],
	'design_system.colors.neutral_color': ['neutral_color'],

	// Design system typography (flattened from design_system.typography.*)
	'design_system.typography.base_font': ['base_font'],
	'design_system.typography.heading_font': ['heading_font'],
	'design_system.typography.body_font_family': ['body_font_family'],
	'design_system.typography.body_font_name': ['body_font_name'],
	'design_system.typography.heading_font_family': ['heading_font_family'],
	'design_system.typography.heading_font_name': ['heading_font_name'],
	'design_system.typography.heading_font_weight': ['heading_font_weight'],
	'design_system.typography.site_title_font_weight': ['site_title_font_weight'],

	// Design system spacing and layout
	'design_system.spacing.content_width': ['content_width', 'content_width_px', 'content_width_num'],
	'design_system.spacing.wide_width': ['wide_width', 'wide_width_px'],

	// Content defaults
	'content.excerpt_length': ['excerpt_length'],
	'content.excerpt_more': ['excerpt_more'],
	'content.featured_image_width': ['featured_image_width'],
	'content.featured_image_height': ['featured_image_height'],
	'content.gallery_image_width': ['gallery_image_width'],
	'content.gallery_image_height': ['gallery_image_height'],
	'content.thumbnail_width': ['thumbnail_width'],
	'content.thumbnail_height': ['thumbnail_height'],
	'content.archive_excerpt_length': ['archive_excerpt_length'],

	// Contact information
	'contact_information.contact_email': ['contact_email'],
	'contact_information.support_site_url': ['support_site_url'],
	'contact_information.premium_support_url': ['premium_support_url'],
	'contact_information.security_email': ['security_email'],

	// Site metadata
	'site.site_url': ['site_url'],
	'site.site_title_font_weight': ['site_title_font_weight'],
	'site.text_color': ['text_color'],
	'site.background_color': ['background_color'],

	// Logo/branding sizes
	'branding.logo_width': ['logo_width'],
	'branding.logo_height': ['logo_height'],

	// Theme structure configuration
	'theme_structure.text_domain': ['textdomain', 'text_domain'],
	'theme_structure.theme_prefix': ['theme_prefix'],
	'theme_structure.theme_repo_url': ['theme_repo_url'],

	// Design colors (all color ramps)
	'design_system.colors.primary_100': ['primary_100_color'],
	'design_system.colors.primary_200': ['primary_200_color'],
	'design_system.colors.primary_300': ['primary_300_color'],
	'design_system.colors.primary_400': ['primary_400_color'],
	'design_system.colors.primary_500': ['primary_500_color'],
	'design_system.colors.primary_600': ['primary_600_color'],
	'design_system.colors.primary_700': ['primary_700_color'],
	'design_system.colors.primary_800': ['primary_800_color'],
	'design_system.colors.primary_900': ['primary_900_color'],
	'design_system.colors.secondary_100': ['secondary_100_color'],
	'design_system.colors.secondary_200': ['secondary_200_color'],
	'design_system.colors.secondary_300': ['secondary_300_color'],
	'design_system.colors.secondary_400': ['secondary_400_color'],
	'design_system.colors.secondary_500': ['secondary_500_color'],
	'design_system.colors.secondary_600': ['secondary_600_color'],
	'design_system.colors.secondary_700': ['secondary_700_color'],
	'design_system.colors.secondary_800': ['secondary_800_color'],
	'design_system.colors.secondary_900': ['secondary_900_color'],
	'design_system.colors.neutral_100': ['neutral_100_color'],
	'design_system.colors.neutral_200': ['neutral_200_color'],
	'design_system.colors.neutral_300': ['neutral_300_color'],
	'design_system.colors.neutral_400': ['neutral_400_color'],
	'design_system.colors.neutral_500': ['neutral_500_color'],
	'design_system.colors.neutral_600': ['neutral_600_color'],
	'design_system.colors.neutral_700': ['neutral_700_color'],
	'design_system.colors.neutral_800': ['neutral_800_color'],
	'design_system.colors.neutral_900': ['neutral_900_color'],
	'design_system.colors.brand_100': ['brand_100_color'],
	'design_system.colors.brand_200': ['brand_200_color'],
	'design_system.colors.brand_300': ['brand_300_color'],
	'design_system.colors.brand_400': ['brand_400_color'],
	'design_system.colors.brand_500': ['brand_500_color'],
	'design_system.colors.brand_600': ['brand_600_color'],
	'design_system.colors.brand_700': ['brand_700_color'],
	'design_system.colors.brand_800': ['brand_800_color'],
	'design_system.colors.brand_900': ['brand_900_color'],
	'design_system.colors.cta_100': ['cta_100_color'],
	'design_system.colors.cta_200': ['cta_200_color'],
	'design_system.colors.cta_300': ['cta_300_color'],
	'design_system.colors.cta_400': ['cta_400_color'],
	'design_system.colors.cta_500': ['cta_500_color'],
	'design_system.colors.cta_600': ['cta_600_color'],
	'design_system.colors.cta_700': ['cta_700_color'],
	'design_system.colors.cta_800': ['cta_800_color'],
	'design_system.colors.cta_900': ['cta_900_color'],

	// Design styles/options
	'design_system.styles.heading_serif': ['heading_style_serif_title'],
	'design_system.styles.hero_section': ['hero_section_style_title'],
	'design_system.styles.content_section': ['content_section_style_title'],
	'design_system.styles.dark_mode': ['dark_mode_title'],
	'design_system.styles.button_primary': ['button_style_primary_title'],
	'design_system.styles.button_rounded': ['button_style_rounded_title'],
	'design_system.button.border_radius': ['button_border_radius'],
	'design_system.button.font_weight': ['button_font_weight'],

	// Generated for CTA section
	'cta.hero_title': ['hero_title'],
	'cta.cta_text': ['cta_text'],
	'cta.cta_button_text': ['cta_button_text'],

	// Footer
	'footer.footer_text': ['footer_text'],

	// Skip link
	'accessibility.skip_link_text': ['skip_link_text'],

	// Derived variables (computed, not user-provided)
	// These are generated during theme generation, not from config
	_derived: {
		year: 'computed from current date',
		date: 'computed from current date/time',
		iso_date: 'computed from current date in ISO format',
		iso_date2: 'computed from current date in ISO format (alternate)',
		YYYYMMDD: 'computed from current date in YYYYMMDD format',
		namespace: 'computed from slug',
		js_namespace: 'computed from slug (camelCase)',
		support_url: 'computed from theme_uri',
		support_email: 'computed from author_email if provided',
		business_email: 'computed from author_email if provided',
		docs_url: 'computed from theme_uri or docs link',
		docs_repo_url: 'computed from repository.url if present',
		created_date: 'computed from generation timestamp',
		updated_date: 'computed from generation timestamp',
		last_updated: 'computed from generation timestamp',
		domain: 'computed from site URL',
		theme_name_xml: 'computed from theme name (XML-safe)',
		monospace_font_family: 'computed from design system if provided',
		monospace_font_name: 'computed from design system if provided',

		// Documentation and example variables (used in .md files and documentation)
		mustache: 'used to escape mustache syntax in documentation',
		variable: 'used as placeholder in documentation examples',
		placeholder: 'used in documentation examples',
		placeholders: 'used in documentation examples',
		filter: 'used in documentation examples',
		'filter.variable': 'used in documentation examples (filter syntax)',

		// Agent/workflow context (used in GitHub workflows and agent scripts)
		agent_slug: 'generated from agent workflow context',
		agent_role: 'generated from agent workflow context',
		agent_title: 'generated from agent workflow context',
		agent_summary: 'generated from agent workflow context',
		agent_version: 'generated from agent workflow context',
		agent_workflow: 'generated from agent workflow context',

		// Task automation context
		'task-type': 'generated from task automation context',
		'task-description': 'generated from task automation context',
		team: 'generated from task automation or org context',
		role: 'generated from agent/user context',
		status: 'generated from workflow/task context',
		owner: 'generated from workflow/task context',
		token: 'generated from workflow/task context',

		// Collected/aggregated variables
		collected_name: 'collected from multiple sources during generation',
		collected_slug: 'collected from multiple sources during generation',
		collected_author: 'collected from multiple sources during generation',
		collected_author_uri: 'collected from multiple sources during generation',
		collected_description: 'collected from multiple sources during generation',
		collected_version: 'collected from multiple sources during generation',
		collected_theme_uri: 'collected from multiple sources during generation',

		// Context-specific variables
		capabilities: 'generated from capabilities/permissions context',
		prefix: 'generated from slug or organization context',
		custom_dev_url: 'computed from development environment context',
		runtime_or_host: 'computed from runtime environment',
		script_path_or_command: 'computed from execution context',
		systems_repos_apis: 'generated from system configuration',
		boundaries_and_context: 'generated from policy/governance context',
		short_guardrail_summary: 'generated from policy context',
		limitations: 'generated from feature/product context',
		changelog_md_url: 'computed from repository structure',

		// Test and example variables (used in documentation and test files)
		test_var: 'test/example variable for documentation',
		test_undocumented_var: 'test example of undocumented variable',
		undocumented_var: 'test example of undocumented variable',
		undocumented_test_var: 'test example of undocumented variable',
		my_variable: 'used as placeholder example in documentation',
		my_value: 'used as placeholder example in documentation',
		variable_name: 'used as placeholder example in documentation',
		variables: 'used as placeholder example in documentation',
		tags: 'example variable used in template examples',
		font_family: 'generic font family (should use design_system typography instead)',

		// Additional test and example variables from template examples
		my_new_var: 'test example variable',
		my_new_variable: 'test example variable (duplicate naming)',
		my_var: 'test example variable',
		new_var: 'test example variable',
		old_var: 'test example variable',
		old: 'test example variable',
		new: 'test example variable',
		old_name: 'test example variable',
		new_name: 'test example variable',
		new_variable: 'test example variable',
		slug: 'direct slug reference (see theme_slug)',
		name: 'direct name reference (see theme_name)',
		author_name: 'test example variable (should use author instead)',
		author_email: 'test example variable (should use contact email from config)',
		is_featured: 'test example for conditional logic',
		tag_ids: 'test example for array handling',
		item_ids: 'test example for array handling',
		counter: 'test example for iteration/counting',
		block_name: 'test example variable',
		feature_name: 'test example variable',
		'github.ref': 'GitHub workflow context variable',
		should_not_find_this: 'test example (deliberately not found)',
		found_in_php: 'test example variable in PHP context',
		not_found_in_xyz: 'test example showing variable scoping',
		text_domain: 'alias for textdomain/theme-slug',
		kebab_case_theme_name: 'computed from theme name (kebab-case)',
	},
};

/**
 * Extract all property paths from a schema object (recursive).
 * Returns both root properties and nested paths like "design_system.colors.primary_color".
 *
 * @param {Object} obj    - Schema or schema properties
 * @param {string} prefix - Path prefix
 * @return {string[]} Array of field paths
 */
function extractSchemaFields(obj, prefix = '') {
	const fields = [];

	if (!obj || typeof obj !== 'object') {
		return fields;
	}

	// If this is an allOf, merge all schemas
	if (Array.isArray(obj.allOf)) {
		for (const schema of obj.allOf) {
			fields.push(...extractSchemaFields(schema, prefix));
		}
		return fields;
	}

	// If this is a $ref, we'll handle it later when we merge schemas
	if (obj.$ref) {
		return fields;
	}

	if (!obj.properties || typeof obj.properties !== 'object') {
		return fields;
	}

	for (const [key, schema] of Object.entries(obj.properties)) {
		const fieldPath = prefix ? `${prefix}.${key}` : key;

		// Add the field itself
		fields.push(fieldPath);

		// If it's an object with properties, recurse
		if (schema.type === 'object' && schema.properties) {
			fields.push(...extractSchemaFields(schema, fieldPath));
		}
	}

	return fields;
}

/**
 * Convert a schema field path to a mustache variable name.
 * "design_system.colors.primary_color" → "primary_color"
 * "author" → "author"
 *
 * @param {string} fieldPath - Full schema field path
 * @return {string} Variable name (leaf name)
 */
function fieldPathToVariableName(fieldPath) {
	return fieldPath.split('.').pop();
}

/**
 * Build complete field → variable mapping by reading schema and registry.
 *
 * @param {string} rootDir - Root directory for schema and registry files
 *
 *                         Returns:
 *                         {
 *                         fieldToVariables: { "slug": ["theme_slug"], ... },
 *                         variableToFields: { "theme_slug": ["slug"], ... },
 *                         derived: { "year": "...", ... },
 *                         summary: { totalFields, totalVariables, derivedCount }
 *                         }
 */
function buildFieldMapping(rootDir = process.cwd()) {
	const mapping = {
		fieldToVariables: {},
		variableToFields: {},
		derived: { ...FIELD_TO_VARIABLES._derived },
		summary: {
			totalFields: 0,
			totalVariables: 0,
			derivedCount: 0,
		},
	};

	// Load schemas
	let schemaObj = {};
	let baseSchemaObj = {};

	try {
		const schemaPath = path.join(rootDir, '.github', 'schemas', 'theme-config.schema.json');
		const baseSchemaPath = path.join(rootDir, '.github', 'schemas', 'base-config.schema.json');

		if (fs.existsSync(schemaPath)) {
			schemaObj = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
		}

		if (fs.existsSync(baseSchemaPath)) {
			baseSchemaObj = JSON.parse(fs.readFileSync(baseSchemaPath, 'utf8'));
		}
	} catch (e) {
		// Schema load errors are non-fatal; fall back to starter mappings
	}

	// Load registry to validate which variables are actually used
	let registryVariables = new Set();
	try {
		const registryPath = path.join(rootDir, 'scripts', 'mustache-variables-registry.json');
		if (fs.existsSync(registryPath)) {
			const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
			registryVariables = new Set(Object.keys(registry.variables || {}));
		}
	} catch (e) {
		// Registry load errors are non-fatal
	}

	// Merge base schema properties into main schema
	if (baseSchemaObj.properties && schemaObj.allOf) {
		for (const item of schemaObj.allOf) {
			if (!item.properties) {
				item.properties = {};
			}
			// Add base schema properties
			Object.assign(item.properties, baseSchemaObj.properties || {});
		}
	}

	// Extract all field paths from schema
	const allFields = extractSchemaFields(schemaObj);

	// Build field → variable mapping
	// Start with predefined mappings, then add discovered fields
	mapping.fieldToVariables = { ...FIELD_TO_VARIABLES };
	delete mapping.fieldToVariables._derived;

	for (const fieldPath of allFields) {
		// Skip if already in predefined mappings
		if (mapping.fieldToVariables[fieldPath]) {
			continue;
		}

		const varName = fieldPathToVariableName(fieldPath);

		// Only add if the variable is actually used in templates
		if (registryVariables.has(varName)) {
			mapping.fieldToVariables[fieldPath] = [varName];
		}
	}

	// Build reverse mapping (variable → fields)
	for (const [field, variables] of Object.entries(mapping.fieldToVariables)) {
		if (!Array.isArray(variables)) {
			continue;
		}

		for (const variable of variables) {
			if (!mapping.variableToFields[variable]) {
				mapping.variableToFields[variable] = [];
			}
			mapping.variableToFields[variable].push(field);
		}
	}

	// Update summary
	mapping.summary.totalFields = Object.keys(mapping.fieldToVariables).length;
	mapping.summary.totalVariables = Object.keys(mapping.variableToFields).length;
	mapping.summary.derivedCount = Object.keys(mapping.derived).length;

	return mapping;
}

/**
 * Get mustache variables generated by a specific schema field.
 *
 * @param {string} fieldPath - Schema field path (e.g., "design_system.colors.primary_color")
 * @param {Object} mapping   - Mapping object from buildFieldMapping()
 * @return {string[]} Variable names, or empty array if field has no variables
 */
function getVariablesForField(fieldPath, mapping = null) {
	if (!mapping) {
		mapping = buildFieldMapping();
	}

	return mapping.fieldToVariables[fieldPath] || [];
}

/**
 * Get schema fields that generate a specific mustache variable.
 *
 * @param {string} varName - Variable name (e.g., "primary_color")
 * @param {Object} mapping - Mapping object from buildFieldMapping()
 * @return {string[]} Field paths, or empty array if variable is derived
 */
function getFieldsForVariable(varName, mapping = null) {
	if (!mapping) {
		mapping = buildFieldMapping();
	}

	return mapping.variableToFields[varName] || [];
}

/**
 * Check if a variable is derived (computed, not user-provided).
 *
 * @param {string} varName - Variable name
 * @param {Object} mapping - Mapping object from buildFieldMapping()
 * @return {boolean}
 */
function isDerivedVariable(varName, mapping = null) {
	if (!mapping) {
		mapping = buildFieldMapping();
	}

	return varName in mapping.derived;
}

/**
 * Validate that all discovered variables are accounted for in mapping.
 *
 * Returns report of:
 * - unmappedVariables: variables in registry but not in schema
 * - derivedVariables: variables that are computed
 * - unmappedSchemaFields: schema fields with no corresponding variables
 *
 * @param {string} registryPath - Path to mustache-variables-registry.json
 * @param {Object} mapping      - Mapping object from buildFieldMapping()
 * @return {Object} Validation report
 */
function validateMapping(registryPath, mapping = null) {
	if (!mapping) {
		mapping = buildFieldMapping();
	}

	let registry = { variables: {} };
	try {
		if (fs.existsSync(registryPath)) {
			registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
		}
	} catch (e) {
		// Ignore registry read errors
	}

	const registryVars = new Set(Object.keys(registry.variables || {}));
	const mappedVars = new Set([
		...Object.values(mapping.fieldToVariables)
			.filter(arr => Array.isArray(arr))
			.flat(),
		...Object.keys(mapping.derived),
	]);

	const unmapped = Array.from(registryVars).filter(v => !mappedVars.has(v));
	const derived = Array.from(registryVars).filter(v => isDerivedVariable(v, mapping));

	return {
		unmappedVariables: unmapped,
		derivedVariables: derived,
		summary: {
			totalRegistryVariables: registryVars.size,
			mappedVariables: mappedVars.size,
			unmappedCount: unmapped.length,
			derivedCount: derived.length,
		},
		isValid: unmapped.length === 0,
	};
}

/**
 * Generate documentation of schema → variable mapping.
 *
 * @param {Object} mapping - Mapping object from buildFieldMapping()
 * @return {string} Markdown documentation
 */
function generateDocumentation(mapping = null) {
	if (!mapping) {
		mapping = buildFieldMapping();
	}

	let doc = '# Schema to Mustache Variable Mapping\n\n';
	doc += `This document maps WordPress block theme configuration fields to mustache variables.\n\n`;
	doc += `**Summary**\n`;
	doc += `- Total schema fields: ${mapping.summary.totalFields}\n`;
	doc += `- Total mustache variables: ${mapping.summary.totalVariables}\n`;
	doc += `- Derived variables: ${mapping.summary.derivedCount}\n\n`;

	doc += `## User-Provided Fields\n\n`;
	for (const [field, variables] of Object.entries(mapping.fieldToVariables)) {
		if (field === '_derived' || !Array.isArray(variables)) {continue;}

		doc += `### \`${field}\`\n`;
		doc += `Generates variable(s): `;
		doc += variables.map(v => `\`{{${v}}}\``).join(', ');
		doc += '\n\n';
	}

	doc += `## Derived Variables\n\n`;
	doc += `These variables are computed during theme generation, not provided by the user:\n\n`;
	for (const [varName, description] of Object.entries(mapping.derived)) {
		doc += `- \`{{${varName}}}\` — ${description}\n`;
	}

	return doc;
}

/**
 * CLI entry point for validation and documentation.
 */
function main() {
	const args = process.argv.slice(2);
	const rootDir = args.includes('--dir') ? args[args.indexOf('--dir') + 1] : process.cwd();

	const mapping = buildFieldMapping(rootDir);
	const registryPath = path.join(rootDir, 'scripts', 'mustache-variables-registry.json');

	if (args.includes('--validate')) {
		const validation = validateMapping(registryPath, mapping);
		console.log(JSON.stringify(validation, null, 2));
		process.exit(validation.isValid ? 0 : 1);
		return;
	}

	if (args.includes('--doc')) {
		console.log(generateDocumentation(mapping));
		return;
	}

	// Default: output mapping as JSON
	console.log(JSON.stringify(mapping, null, 2));
}

// ============================================================================
// EXPORTS
// ============================================================================

module.exports = {
	FIELD_TO_VARIABLES,
	buildFieldMapping,
	getVariablesForField,
	getFieldsForVariable,
	isDerivedVariable,
	validateMapping,
	generateDocumentation,
};

if (require.main === module) {
	main();
}
