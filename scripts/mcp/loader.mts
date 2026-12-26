/**
 * Library wrapper for MCP server.
 *
 * Exposes the functions needed by the MCP tools, wrapping generate-theme.js
 * CLI and schema utilities so they can be used as a library.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { execSync } from 'node:child_process';

import type {
	ConfigSchema,
	SchemaError,
	ThemeConfig,
	GenerateOptions,
} from './generator.mts';

const __dirname = path.dirname( fileURLToPath( import.meta.url ) );

let cachedSchema: ConfigSchema | null = null;
const ajv = new Ajv( { strict: false } );
addFormats( ajv );

/**
 * Load the theme configuration schema from JSON files.
 *
 * @return The merged schema.
 */
export async function loadSchema(): Promise< ConfigSchema > {
	if ( cachedSchema ) {
		return cachedSchema;
	}

	const baseSchemaPath = path.resolve(
		__dirname,
		'..',
		'..',
		'..',
		'.github',
		'schemas',
		'base-config.schema.json'
	);

	const themeSchemaPath = path.resolve(
		__dirname,
		'..',
		'..',
		'.github',
		'schemas',
		'theme-config.schema.json'
	);

	try {
		const baseSchemaText = fs.readFileSync( baseSchemaPath, 'utf8' );
		const themeSchemaText = fs.readFileSync( themeSchemaPath, 'utf8' );

		const baseSchema = JSON.parse( baseSchemaText );
		const themeSchema = JSON.parse( themeSchemaText );

		// Merge schemas: base properties + theme properties
		const mergedRequired = new Set< string >( baseSchema.required || [] );

		// Add theme required fields
		if ( themeSchema.required ) {
			themeSchema.required.forEach( ( f: string ) =>
				mergedRequired.add( f )
			);
		}

		// Add required from allOf items
		if ( Array.isArray( themeSchema.allOf ) ) {
			for ( const item of themeSchema.allOf ) {
				if ( Array.isArray( item.required ) ) {
					item.required.forEach( ( f: string ) =>
						mergedRequired.add( f )
					);
				}
			}
		}

		// Merge properties
		const baseProps = baseSchema.properties || {};
		const themeProps: Record< string, unknown > = {};

		if ( Array.isArray( themeSchema.allOf ) ) {
			for ( const item of themeSchema.allOf ) {
				if ( item.properties ) {
					Object.assign( themeProps, item.properties );
				}
			}
		} else {
			Object.assign( themeProps, themeSchema.properties || {} );
		}

		cachedSchema = {
			required: Array.from( mergedRequired ),
			properties: {
				...baseProps,
				...themeProps,
			},
		} as ConfigSchema;

		return cachedSchema;
	} catch ( error ) {
		throw new Error(
			`Failed to load theme schema: ${ ( error as Error ).message }`
		);
	}
}

/**
 * Apply defaults to a configuration using the generator's defaults.
 *
 * Uses the generate-theme.js script to get defaults.
 *
 * @param config Configuration to apply defaults to.
 * @return Configuration with defaults applied.
 */
export async function applyDefaults(
	config: ThemeConfig
): Promise< Record< string, unknown > > {
	const schema = await loadSchema();

	// Apply schema defaults to the configuration
	const result = { ...config };

	for ( const [ field, definition ] of Object.entries( schema.properties ) ) {
		if (
			result[ field ] === undefined &&
			definition.default !== undefined
		) {
			result[ field ] = definition.default;
		}
	}

	// Apply derived values
	if ( result.theme_slug && ! result.theme_repo_url ) {
		const author = ( result.author as string ) || 'lightspeedwp';
		result.theme_repo_url = `https://github.com/${ author }/${ result.theme_slug }`;
	}

	if ( ! result.license_uri ) {
		result.license_uri = 'https://www.gnu.org/licenses/gpl-3.0.html';
	}

	return result;
}

/**
 * Validate a configuration against the schema.
 *
 * @param config Configuration to validate.
 * @return Validation result with errors if invalid.
 */
export async function validateConfig(
	config: Record< string, unknown >
): Promise< {
	valid: boolean;
	errors: SchemaError[] | null;
} > {
	const schema = await loadSchema();

	// Convert schema to JSON Schema format for AJV
	const jsonSchema = {
		type: 'object',
		properties: schema.properties,
		required: schema.required,
	};

	const validate = ajv.compile( jsonSchema );
	const valid = validate( config ) as boolean;

	if ( ! valid ) {
		const errors = ( validate.errors || [] ).map( ( err ) => ( {
			instancePath: err.instancePath || '',
			message: err.message || 'invalid',
		} ) );
		return { valid: false, errors };
	}

	return { valid: true, errors: null };
}

/**
 * Generate a theme using the generate-theme.js CLI.
 *
 * @param config  Configuration for the theme.
 * @param options Generation options.
 * @return Path to the generated theme.
 */
export async function generateTheme(
	config: ThemeConfig,
	options?: GenerateOptions | boolean
): Promise< string > {
	const opts =
		typeof options === 'boolean' ? { inPlace: options } : options || {};
	const outputDir =
		opts.outputDir ||
		path.join(
			process.cwd(),
			'generated-themes',
			String( config.theme_slug )
		);

	try {
		// Build command to spawn generate-theme.js
		const args: string[] = [];

		for ( const [ key, value ] of Object.entries( config ) ) {
			if ( value !== undefined && value !== null ) {
				const argKey = key.replace( /([A-Z])/g, '_$1' ).toLowerCase();
				if ( typeof value === 'string' || typeof value === 'number' ) {
					args.push( `--${ argKey }=${ value }` );
				}
			}
		}

		args.push( `--output=${ outputDir }` );

		if ( opts.inPlace ) {
			args.push( '--force' );
		}

		const scriptPath = path.resolve( __dirname, '..', 'generate-theme.js' );
		const command = `node ${ scriptPath } ${ args.join( ' ' ) }`;

		execSync( command, {
			stdio: 'pipe',
			cwd: process.cwd(),
		} );

		return outputDir;
	} catch ( error ) {
		throw new Error(
			`Failed to generate theme: ${ ( error as Error ).message }`
		);
	}
}
