/**
 * Configuration validation and normalisation for local MCP theme generation.
 *
 * Uses the generator's own defaults and validation, not standalone validators.
 */

import {
	applyDefaults,
	loadSchema,
	validateConfig,
	type ThemeConfig,
} from './generator.mts';

export type ValueSource = 'supplied' | 'derived' | 'default';

export interface Issue {
	path: string;
	message: string;
}

export interface ValidationResult {
	valid: boolean;
	errors: Issue[];
	warnings: Issue[];
	normalised: Record< string, { value: unknown; source: ValueSource } >;
	values: Record< string, unknown >;
}

export interface ValueChange {
	field: string;
	before: unknown;
	after: unknown;
}

// Values the generator works out from other values rather than defaulting.
const DERIVED = new Set( [
	'theme_repo_url', // Auto-generated from author + theme_slug if not provided
	'license_uri', // Can be derived from license if not provided
] );

// How each derived value is worked out, for discover.
const DERIVED_FROM: Record< string, string > = {
	theme_repo_url: 'https://github.com/lightspeedwp/<theme_slug>',
	license_uri: 'based on license field',
};

/**
 * Validate a configuration and describe where each value comes from.
 *
 * @param config Configuration from the client.
 * @return Result.
 */
export async function validateConfiguration(
	config: unknown
): Promise< ValidationResult > {
	if ( ! config || typeof config !== 'object' || Array.isArray( config ) ) {
		return {
			valid: false,
			errors: [ { path: '', message: 'config must be an object' } ],
			warnings: [],
			normalised: {},
			values: {},
		};
	}
	const input = config as ThemeConfig;

	const schema = await loadSchema();
	const full = await applyDefaults( input );
	const validation = await validateConfig( full );
	const errors = ( validation.errors || [] ).map( ( error ) => ( {
		path: error.instancePath || '',
		message: error.message || 'invalid',
	} ) );

	const supplied = ( key: string ) => Object.hasOwn( input, key );
	const normalised: ValidationResult[ 'normalised' ] = {};
	const values: ValidationResult[ 'values' ] = {};
	for ( const key of Object.keys( schema.properties ) ) {
		if ( key === '_comment' || full[ key ] === undefined ) {
			continue;
		}
		let source: ValueSource = 'default';
		if ( supplied( key ) ) {
			source = 'supplied';
		} else if ( DERIVED.has( key ) ) {
			source = 'derived';
		}
		normalised[ key ] = { value: full[ key ], source };
		values[ key ] = full[ key ];
	}

	const warnings: Issue[] = [];
	if ( ! supplied( 'theme_repo_url' ) ) {
		warnings.push( {
			path: '/urls/theme_repo_url',
			message: `Not supplied, so it defaults to ${ String(
				full.urls?.theme_repo_url || full.theme_repo_url
			) }. Set it if the theme lives elsewhere.`,
		} );
	}
	for ( const key of Object.keys( input ) ) {
		if ( ! Object.hasOwn( schema.properties, key ) ) {
			warnings.push( {
				path: `/${ key }`,
				message: 'Not part of the configuration schema.',
			} );
		}
	}

	return {
		valid: validation.valid,
		errors,
		warnings,
		normalised,
		values,
	};
}

/**
 * List the configuration values that differ between two previews.
 *
 * @param before Values from the earlier preview.
 * @param after  Values from this preview.
 * @return Changes.
 */
export function diffValues(
	before: Record< string, unknown >,
	after: Record< string, unknown >
): ValueChange[] {
	const keys = new Set( [
		...Object.keys( before ),
		...Object.keys( after ),
	] );
	return [ ...keys ]
		.sort()
		.filter(
			( key ) =>
				JSON.stringify( before[ key ] ) !==
				JSON.stringify( after[ key ] )
		)
		.map( ( key ) => ( {
			field: key,
			before: before[ key ],
			after: after[ key ],
		} ) );
}

/**
 * Describe the configuration the generator accepts, for discover.
 *
 * Defaults are the generator's own (applyDefaults), not the schema's
 * `default` values.
 *
 * @return Description.
 */
export async function describeConfiguration(): Promise<
	Record< string, unknown >
> {
	const schema = await loadSchema();
	const required = new Set( schema.required || [] );
	// Apply defaults to a minimal configuration to read the generator's own.
	const sample = {
		theme_slug: 'example-theme',
		theme_name: 'Example',
		author: 'Example Author',
		theme_uri: 'https://example.com',
	};
	const defaults = await applyDefaults( sample );

	const fields: Record< string, Record< string, unknown > > = {};
	for ( const [ key, property ] of Object.entries( schema.properties ) ) {
		if ( key === '_comment' ) {
			continue;
		}
		const field: Record< string, unknown > = {
			type: property.type,
			required: required.has( key ),
			description: property.description,
		};
		for ( const rule of [
			'pattern',
			'enum',
			'minLength',
			'maxLength',
			'examples',
			'items',
			'format',
		] ) {
			if ( property[ rule ] !== undefined ) {
				field[ rule ] = property[ rule ];
			}
		}
		if ( required.has( key ) ) {
			field.default = null;
		} else if ( DERIVED_FROM[ key ] ) {
			field.default = { derived: DERIVED_FROM[ key ] };
		} else if (
			defaults[ key ] !== undefined &&
			! Object.hasOwn( sample, key )
		) {
			field.default = defaults[ key ];
		} else {
			field.default = null;
		}
		fields[ key ] = field;
	}

	return {
		fields,
		limits: [
			'theme_slug: 2 to 50 characters, lowercase letters, numbers and hyphens.',
			'Min WordPress version: 6.0 or later recommended.',
			'Min PHP version: 8.0 or later recommended.',
		],
		destination:
			'The final folder for the theme. Defaults to generated-themes/<theme_slug> in the scaffold checkout. See the contract for refused folders.',
		contract: 'docs/MCP-THEME-GENERATION.md',
	};
}
