#!/usr/bin/env node

/**
 * scripts/validation/validate-mustache-schema.js
 *
 * Validates mustache variable registry against schema and actual file usage.
 * This ensures the registry stays in sync with both:
 * 1. The theme-config.schema.json (all variables are accounted for)
 * 2. Actual template files (no undocumented variables in use)
 *
 * Usage:
 *   node scripts/validation/validate-mustache-schema.js              # Full validation
 *   node scripts/validation/validate-mustache-schema.js --ci-fail    # CI mode (exit 1 if issues)
 *   node scripts/validation/validate-mustache-schema.js --json       # JSON output
 */

const fs = require('fs');
const path = require('path');
const { buildRegistry } = require('../utils/scan-core');
const {
	buildFieldMapping,
	validateMapping,
	isDerivedVariable,
} = require('../utils/schema-to-variables-mapping');

const ROOT_DIR = path.resolve(__dirname, '../..');
const REGISTRY_PATH = path.join(ROOT_DIR, 'scripts', 'mustache-variables-registry.json');
const SCHEMA_PATH = path.join(ROOT_DIR, 'theme-config.schema.json');

// Theme-specific scan directories (must match scan-mustache-variables.js)
const THEME_SCAN_DIRS = [
	'.',
	'theme-template',
	'.github',
	'docs',
];

/**
 * Load and parse a JSON file, returning empty object on error.
 * @param filePath
 */
function loadJson(filePath) {
	try {
		if (!fs.existsSync(filePath)) {
			return null;
		}
		return JSON.parse(fs.readFileSync(filePath, 'utf8'));
	} catch (e) {
		return null;
	}
}

/**
 * Validate registry structure.
 *
 * Returns:
 * {
 *   valid: boolean,
 *   errors: string[],
 *   warnings: string[]
 * }
 * @param registry
 */
function validateRegistryStructure(registry) {
	const errors = [];
	const warnings = [];

	if (!registry) {
		errors.push('Registry is empty or not parseable');
		return { valid: false, errors, warnings };
	}

	if (!registry.summary) {
		errors.push('Registry missing required "summary" field');
	} else {
		if (typeof registry.summary.totalFiles !== 'number') {
			errors.push('Registry.summary.totalFiles must be a number');
		}
		if (typeof registry.summary.uniqueVariables !== 'number') {
			errors.push('Registry.summary.uniqueVariables must be a number');
		}
	}

	if (!registry.variables || typeof registry.variables !== 'object') {
		errors.push('Registry missing required "variables" object');
		return { valid: errors.length === 0, errors, warnings };
	}

	// Validate each variable entry
	for (const [varName, varData] of Object.entries(registry.variables)) {
		if (!varData.name) {
			errors.push(`Variable "${varName}" missing "name" field`);
		}
		if (!Array.isArray(varData.files)) {
			errors.push(`Variable "${varName}" missing "files" array`);
		}
		if (typeof varData.count !== 'number') {
			errors.push(`Variable "${varName}" missing or invalid "count" field`);
		}
		if (varData.count === 0) {
			warnings.push(`Variable "${varName}" has count of 0 (unused)`);
		}
	}

	return {
		valid: errors.length === 0,
		errors,
		warnings,
	};
}

/**
 * Validate that registry matches actual file usage.
 *
 * Re-scans template files and compares with registry.
 *
 * Returns:
 * {
 *   valid: boolean,
 *   registryUpToDate: boolean,
 *   missingInRegistry: string[],
 *   unusedInRegistry: string[],
 *   errors: string[],
 *   warnings: string[]
 * }
 * @param registry
 */
function validateRegistryAccuracy(registry) {
	const errors = [];
	const warnings = [];

	// Rescan files to get current state
	const { results: scanResults } = buildRegistry({
		directories: THEME_SCAN_DIRS,
		rootDir: ROOT_DIR,
	});

	const registryVars = new Set(Object.keys(registry.variables || {}));
	const scannedVars = new Set(Object.keys(scanResults.variables || {}));

	const missingInRegistry = Array.from(scannedVars).filter(v => !registryVars.has(v));
	const unusedInRegistry = Array.from(registryVars).filter(v => !scannedVars.has(v));

	if (missingInRegistry.length > 0) {
		errors.push(`${missingInRegistry.length} variable(s) found in files but not in registry: ${missingInRegistry.join(', ')}`);
	}

	if (unusedInRegistry.length > 0) {
		warnings.push(`${unusedInRegistry.length} variable(s) in registry not found in files: ${unusedInRegistry.join(', ')}`);
	}

	return {
		valid: errors.length === 0,
		registryUpToDate: missingInRegistry.length === 0 && unusedInRegistry.length === 0,
		missingInRegistry,
		unusedInRegistry,
		errors,
		warnings,
	};
}

/**
 * Validate schema → variable mapping.
 *
 * Returns:
 * {
 *   valid: boolean,
 *   mapping: Object,
 *   unmappedVariables: string[],
 *   errors: string[],
 *   warnings: string[]
 * }
 * @param registry
 */
function validateSchemaMapping(registry) {
	const errors = [];
	const warnings = [];

	// Build field mapping from schema
	const mapping = buildFieldMapping(ROOT_DIR);

	// Validate each variable in registry
	const unmappedVars = [];
	for (const varName of Object.keys(registry.variables || {})) {
		// Check if variable is in field mapping or is derived
		const fields = mapping.variableToFields[varName] || [];
		const isDerived = isDerivedVariable(varName, mapping);

		if (fields.length === 0 && !isDerived) {
			unmappedVars.push(varName);
		}
	}

	if (unmappedVars.length > 0) {
		errors.push(`${unmappedVars.length} variable(s) not in schema and not derived: ${unmappedVars.join(', ')}`);
	}

	return {
		valid: errors.length === 0,
		mapping,
		unmappedVariables: unmappedVars,
		errors,
		warnings,
	};
}

/**
 * Run all validations and return comprehensive report.
 * @param ciMode
 */
function runAllValidations(ciMode = false) {
	const registry = loadJson(REGISTRY_PATH);

	if (!registry) {
		const error = {
			status: 'FAILED',
			reason: 'Registry file not found or not parseable',
			path: REGISTRY_PATH,
			validations: {},
		};
		if (ciMode) {
			console.error(`❌ ${error.reason}`);
			process.exit(1);
		}
		return error;
	}

	// Run validations
	const structureCheck = validateRegistryStructure(registry);
	const accuracyCheck = validateRegistryAccuracy(registry);
	const schemaCheck = validateSchemaMapping(registry);

	// Compile all issues
	const allErrors = [
		...structureCheck.errors,
		...accuracyCheck.errors,
		...schemaCheck.errors,
	];

	const allWarnings = [
		...structureCheck.warnings,
		...accuracyCheck.warnings,
		...schemaCheck.warnings,
	];

	const isValid = allErrors.length === 0;

	const report = {
		status: isValid ? 'PASSED' : 'FAILED',
		timestamp: new Date().toISOString(),
		validations: {
			structure: structureCheck,
			accuracy: accuracyCheck,
			schema: schemaCheck,
		},
		summary: {
			totalErrors: allErrors.length,
			totalWarnings: allWarnings.length,
			registryUpToDate: accuracyCheck.registryUpToDate,
			schemaInSync: schemaCheck.valid,
		},
		errors: allErrors,
		warnings: allWarnings,
	};

	return report;
}

/**
 * Output report to console in human-readable format.
 * @param report
 * @param verbose
 */
function outputReport(report, verbose = false) {
	const status = report.status === 'PASSED' ? '✅' : '❌';
	console.log(`${status} Mustache Variable Registry Validation`);
	console.log(`   Status: ${report.status}`);
	console.log(`   Errors: ${report.summary.totalErrors}`);
	console.log(`   Warnings: ${report.summary.totalWarnings}`);
	console.log('');

	if (report.summary.totalErrors > 0) {
		console.log('Errors:');
		report.errors.forEach(e => console.log(`  ❌ ${e}`));
		console.log('');
	}

	if (report.summary.totalWarnings > 0) {
		console.log('Warnings:');
		report.warnings.forEach(w => console.log(`  ⚠️  ${w}`));
		console.log('');
	}

	if (verbose && report.validations) {
		if (report.validations.accuracy.missingInRegistry.length > 0) {
			console.log('Missing in Registry:');
			report.validations.accuracy.missingInRegistry.forEach(v =>
				console.log(`  - {{${v}}}`)
			);
			console.log('');
		}

		if (report.validations.accuracy.unusedInRegistry.length > 0) {
			console.log('Unused in Registry:');
			report.validations.accuracy.unusedInRegistry.forEach(v =>
				console.log(`  - {{${v}}}`)
			);
			console.log('');
		}

		if (report.validations.schema.unmappedVariables.length > 0) {
			console.log('Unmapped Variables (not in schema):');
			report.validations.schema.unmappedVariables.forEach(v =>
				console.log(`  - {{${v}}}`)
			);
			console.log('');
		}
	}

	if (report.status === 'PASSED') {
		console.log('✨ Registry is valid and in sync!');
	}
}

/**
 * Main CLI entry point.
 */
function main() {
	const args = process.argv.slice(2);
	const isCiMode = args.includes('--ci-fail');
	const isJsonMode = args.includes('--json');
	const isVerbose = args.includes('--verbose');

	const report = runAllValidations(isCiMode);

	if (isJsonMode) {
		console.log(JSON.stringify(report, null, 2));
	} else {
		outputReport(report, isVerbose);
	}

	// Exit with appropriate code
	if (isCiMode && report.status === 'FAILED') {
		console.error('\n❌ To fix, run: npm run scan:mustache -- --update-registry');
		process.exit(1);
	}

	if (report.status === 'FAILED' && !isJsonMode) {
		process.exit(1);
	}
}

if (require.main === module) {
	main();
}

module.exports = {
	validateRegistryStructure,
	validateRegistryAccuracy,
	validateSchemaMapping,
	runAllValidations,
	outputReport,
};
