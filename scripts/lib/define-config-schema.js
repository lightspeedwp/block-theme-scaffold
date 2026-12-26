const fs = require( 'fs' );
const path = require( 'path' );
const { URL } = require( 'url' );

let _cachedJsonSchema = null;
const _cachedMergedSchema = null;

function loadBaseSchema() {
	const basePath = path.resolve(
		__dirname,
		'..',
		'..',
		'..',
		'.github',
		'schemas',
		'base-config.schema.json'
	);

	if ( ! fs.existsSync( basePath ) ) {
		throw new Error( `Base schema file not found: ${ basePath }` );
	}

	const content = fs.readFileSync( basePath, 'utf8' );
	return JSON.parse( content );
}

function mergeSchemas( baseSchema, themeSchema ) {
	const baseProps = baseSchema.properties || {};
	const themeProps = {};

	if ( Array.isArray( themeSchema.allOf ) ) {
		for ( const item of themeSchema.allOf ) {
			if ( item.properties ) {
				Object.assign( themeProps, item.properties );
			}
		}
	} else {
		Object.assign( themeProps, themeSchema.properties || {} );
	}

	const mergedRequired = new Set( baseSchema.required || [] );
	const themeRequired = themeSchema.required || [];
	if ( Array.isArray( themeSchema.allOf ) ) {
		for ( const item of themeSchema.allOf ) {
			if ( Array.isArray( item.required ) ) {
				item.required.forEach( f => mergedRequired.add( f ) );
			}
		}
	}
	themeRequired.forEach( f => mergedRequired.add( f ) );

	return {
		...themeSchema,
		properties: {
			...baseProps,
			...themeProps,
		},
		required: Array.from( mergedRequired ),
	};
}

function loadCanonicalJsonSchema() {
	if ( _cachedJsonSchema ) {
		return _cachedJsonSchema;
	}

	const schemaPath = path.resolve(
		__dirname,
		'..',
		'..',
		'.github',
		'schemas',
		'theme-config.schema.json'
	);
	try {
		const raw = fs.readFileSync( schemaPath, 'utf8' );
		const themeSchema = JSON.parse( raw );
		const baseSchema = loadBaseSchema();
		_cachedJsonSchema = mergeSchemas( baseSchema, themeSchema );
		return _cachedJsonSchema;
	} catch {
		return null;
	}
}

function getCanonicalConfigSchema() {
	return loadCanonicalJsonSchema() || CONFIG_SCHEMA;
}

function buildConfigSchema( jsonSchema ) {
	if ( ! jsonSchema || ! jsonSchema.properties ) {
		return null;
	}

	const schema = {};
	const requiredFields = new Set( jsonSchema.required || [] );

	for ( const [ field, definition ] of Object.entries( jsonSchema.properties ) ) {
		schema[ field ] = {
			...definition,
			stage: definition[ 'x-stage' ] ?? null,
			required: requiredFields.has( field ),
			type: definition.type || 'string',
		};
	}

	return schema;
}

const CONFIG_SCHEMA_FALLBACK = {
	slug: {
		stage: 1,
		required: true,
		type: 'string',
		pattern: /^[a-z0-9-]{2,}$/,
		minLength: 2,
		maxLength: 50,
		description:
			'URL-safe theme identifier (lowercase, hyphens only)',
		example: 'tour-operator',
		default: null,
	},
	name: {
		stage: 1,
		required: true,
		type: 'string',
		minLength: 2,
		maxLength: 100,
		description: 'Human-readable theme name',
		example: 'Tour Operator Theme',
		default: null,
	},
	description: {
		stage: 1,
		required: false,
		type: 'string',
		default: 'A modern WordPress block theme built with accessibility and performance in mind.',
	},
	author: {
		stage: 1,
		required: true,
		type: 'string',
		maxLength: 100,
		default: 'Your Name or Company',
	},
	author_uri: {
		stage: 1,
		required: false,
		type: 'url',
		default: 'https://example.com',
	},
	version: {
		stage: 2,
		required: false,
		type: 'semver',
		default: '1.0.0',
	},
	min_wp_version: {
		stage: 2,
		required: false,
		type: 'version',
		default: '7.1',
	},
	tested_wp_version: {
		stage: 2,
		required: false,
		type: 'version',
		default: '7.1',
	},
	min_php_version: {
		stage: 2,
		required: false,
		type: 'version',
		default: '8.0',
	},
	license: {
		stage: 3,
		required: false,
		type: 'string',
		default: 'GPL-2.0-or-later',
	},
	license_uri: {
		stage: 3,
		required: false,
		type: 'url',
		default: 'https://www.gnu.org/licenses/gpl-2.0.html',
	},
	theme_uri: {
		stage: 3,
		required: false,
		type: 'url',
		default: null,
	},
};

const CONFIG_SCHEMA = (() => {
	const jsonSchema = loadCanonicalJsonSchema();
	return jsonSchema ? buildConfigSchema( jsonSchema ) : CONFIG_SCHEMA_FALLBACK;
})();

function toCliKey( key ) {
	return key;
}

function validateValue( key, value, schema ) {
	const errors = [];

	if ( schema.required && ! value ) {
		errors.push( `${ key } is required` );
		return errors;
	}

	if ( ! value && ! schema.required ) {
		return errors;
	}

	switch ( schema.type ) {
		case 'string': {
			if ( typeof value !== 'string' ) {
				errors.push( `${ key } must be a string` );
				return errors;
			}

			if ( schema.pattern && ! schema.pattern.test( value ) ) {
				errors.push(
					`${ key } must match pattern: ${ schema.pattern }`
				);
			}
			if ( schema.minLength && value.length < schema.minLength ) {
				errors.push(
					`${ key } must be at least ${ schema.minLength } characters`
				);
			}
			if ( schema.maxLength && value.length > schema.maxLength ) {
				errors.push(
					`${ key } must be at most ${ schema.maxLength } characters`
				);
			}
			break;
		}

		case 'url': {
			try {
				const url = new URL( value );
				if ( ! [ 'http:', 'https:' ].includes( url.protocol ) ) {
					errors.push( `${ key } must use http or https protocol` );
				}
			} catch {
				errors.push( `${ key } must be a valid URL` );
			}
			break;
		}

		case 'semver': {
			if ( ! /^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/.test( value ) ) {
				errors.push( `${ key } must be valid semver (e.g., 1.0.0)` );
			}
			break;
		}

		case 'version': {
			if ( ! /^\d+\.\d+(\.\d+)?$/.test( value ) ) {
				errors.push(
					`${ key } must be a valid version (e.g., 6.0 or 8.0.0)`
				);
			}
			break;
		}
	}

	return errors;
}

function validateConfig( config ) {
	const errors = [];
	const warnings = [];

	for ( const [ key, schema ] of Object.entries( CONFIG_SCHEMA ) ) {
		const value = config[ key ];
		const fieldErrors = validateValue( key, value, schema );

		if ( fieldErrors.length > 0 ) {
			if ( schema.required ) {
				errors.push( ...fieldErrors );
			} else {
				warnings.push( ...fieldErrors );
			}
		}
	}

	return {
		valid: errors.length === 0,
		errors,
		warnings,
	};
}

function applyDefaults( config ) {
	const result = { ...config };

	for ( const [ key, schema ] of Object.entries( CONFIG_SCHEMA ) ) {
		if ( result[ key ] === undefined && schema.default !== null ) {
			result[ key ] = schema.default;
		}
	}

	if ( result.slug && ! result.namespace ) {
		result.namespace = result.slug.replace( /-/g, '_' );
	}

	// Only set theme_uri if not already set (null/undefined/empty string)
	if (
		result.slug &&
		( result.theme_uri === undefined ||
			result.theme_uri === null ||
			result.theme_uri === '' )
	) {
		result.theme_uri = `https://wordpress.org/themes/${ result.slug }`;
	}

	if ( result.slug && result.author && ! result.theme_repo_url ) {
		result.theme_repo_url = `https://github.com/${ result.author
			.toLowerCase()
			.replace( /\s+/g, '' ) }/${ result.slug }`;
	}

	return result;
}

function getStageQuestions( stage ) {
	return Object.entries( CONFIG_SCHEMA )
		.filter( ( [ , schema ] ) => schema.stage === stage )
		.map( ( [ key, schema ] ) => ( {
			key,
			...schema,
		} ) );
}

function buildCommandArgs( config ) {
	const args = [];

	for ( const [ key, value ] of Object.entries( config ) ) {
		if ( value !== undefined && value !== null ) {
			args.push( `--${ toCliKey( key ) }`, value );
		}
	}

	return args.join( ' ' );
}

function buildCommand( config, scriptPath = 'scripts/generate-theme.js' ) {
	return `node ${ scriptPath } ${ buildCommandArgs( config ) }`;
}

module.exports = {
	CONFIG_SCHEMA,
	validateValue,
	validateConfig,
	applyDefaults,
	getStageQuestions,
	buildCommand,
	buildCommandArgs,
	getCanonicalConfigSchema,
	loadCanonicalJsonSchema,
};

if ( require.main === module ) {
	const args = process.argv.slice( 2 );
	const command = args[ 0 ];

	switch ( command ) {
		case '--schema':
			console.log( JSON.stringify( CONFIG_SCHEMA, null, 2 ) );
			break;

		case '--stages': {
			const stages = new Set(
				Object.values( CONFIG_SCHEMA ).map( ( s ) => s.stage )
			);
			console.log(
				'Available stages:',
				Array.from( stages ).sort().join( ', ' )
			);
			break;
		}

		case '--keys':
			console.log( Object.keys( CONFIG_SCHEMA ).join( '\n' ) );
			break;

		default:
			console.log( 'Config Schema Utilities' );
			console.log( '' );
			console.log( 'Usage:' );
			console.log(
				'  node scripts/lib/define-config-schema.js --schema     Output schema as JSON'
			);
			console.log(
				'  node scripts/lib/define-config-schema.js --stages     List available stages'
			);
			console.log(
				'  node scripts/lib/define-config-schema.js --keys       List all config keys'
			);
			break;
	}
}
