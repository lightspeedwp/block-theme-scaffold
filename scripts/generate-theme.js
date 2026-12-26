#!/usr/bin/env node

// Parse CLI arguments into argMap. Support both `--key=value` and `--key value`.
const argMap = {};
const argv = process.argv.slice( 2 );
for ( let i = 0; i < argv.length; i++ ) {
	const token = argv[ i ];
	if ( ! token.startsWith( '--' ) ) {
		continue;
	}
	const eqIndex = token.indexOf( '=' );
	if ( eqIndex !== -1 ) {
		const key = token.slice( 2, eqIndex );
		const value = token.slice( eqIndex + 1 );
		argMap[ key ] = value;
	} else {
		const key = token.replace( /^--/, '' );
		const next = argv[ i + 1 ];
		if ( next && ! next.startsWith( '--' ) ) {
			argMap[ key ] = next;
			i++; // skip next
		} else {
			argMap[ key ] = true;
		}
	}
}

// Global placeholders object
let placeholders = {};

/**
 * scripts/generate-theme.js
 *
 * Script to generate a new WordPress block theme from the theme-template/ folder, replacing all moustache placeholders.
 *
 * Uses shared configuration schema from scripts/lib/define-config-schema.js
 *
 * Usage:
 *   CLI Mode: node scripts/generate-theme.js --slug my-theme --name "My Theme" --author "Your Name" ...
 *   JSON Mode: node scripts/generate-theme.js --config theme-config.json
 *   Interactive: Use scripts/generate-theme.agent.js for interactive wizard (see scripts/lib/wizard.js for wizard logic)
 */

const fs = require( 'fs' );
const path = require( 'path' );
const Ajv = require( 'ajv/dist/2020' );
const addFormats = require( 'ajv-formats' );
const colorRamp = require( './utils/color-ramp' );

// Initialize JSON Schema validator
const ajv = new Ajv( { allErrors: true } );
addFormats( ajv );

// Import shared configuration schema
const themeConfigSchema = require( '../.github/schemas/theme-config.schema.json' );

// Load base-config schema so AJV can resolve $ref
const baseConfigSchema = require( '../../.github/schemas/base-config.schema.json' );
ajv.addSchema( baseConfigSchema );

const validateAgainstSchema = ajv.compile( themeConfigSchema );

// Import logger for generation tracking
const FileLogger = require( './utils/logger' );
const logger = new FileLogger( 'generate-theme', 'generation' );

// All files that make up a generated theme live in theme-template/.
// Everything else in this repository is generator tooling and is never copied.
const templateDir = path.resolve( __dirname, '..', 'theme-template' );

// The theme folder: ./output-theme/<slug>/ by default, or --output <folder>.
// Set in runScript() once the slug is known.
let outputDir;

// The accent font, set in runScript() from the config. Empty: no accent font.
const accentFont = { family: '', name: '' };

/**
 * Sanitize user input to prevent security vulnerabilities
 * @param input
 * @param type
 */
function sanitizeInput( input, type = 'text' ) {
	if ( ! input || typeof input !== 'string' ) {
		return '';
	}
	// Remove null bytes and control characters
	const cleaned = Array.from( input )
		.filter( ( char ) => {
			const code = char.charCodeAt( 0 );
			return code >= 0x20 && code !== 0x7f;
		} )
		.join( '' );
	// Trim surrounding whitespace
	let value = cleaned.trim();
	switch ( type ) {
		case 'slug': {
			// Prevent path traversal or path separators
			if (
				value.includes( '..' ) ||
				value.includes( '/' ) ||
				value.includes( '\\\\' )
			) {
				throw new Error( 'path traversal' );
			}
			// Normalize to allowed characters: lowercase, numbers, hyphens
			value = value
				.toLowerCase()
				.replace( /[^a-z0-9-]/g, '-' )
				.replace( /-+/g, '-' )
				.replace( /^-+|-+$/g, '' );
			if ( ! /^[a-z0-9-]{2,}$/.test( value ) ) {
				throw new Error( 'Invalid slug' );
			}
			return value;
		}
		case 'url': {
			const normalized = value.trim();
			const lower = normalized.toLowerCase();
			if ( lower.startsWith( 'javascript:' ) ) {
				throw new Error( 'protocol' );
			}
			if ( ! (
				lower.startsWith( 'http://' ) || lower.startsWith( 'https://' )
			) ) {
				throw new Error( 'Invalid URL' );
			}
			return normalized;
		}
		case 'version': {
			// Accept x.y or x.y.z with optional prerelease
			if ( ! /^\d+\.\d+(?:\.\d+)?(?:-[A-Za-z0-9.-]+)?$/.test( value ) ) {
				throw new Error( 'semantic versioning' );
			}
			return value;
		}
		case 'license': {
			// Keep SPDX-style characters, strip others
			value = value.replace( /[^A-Za-z0-9.+-]/g, '' );
			if ( ! value ) {
				throw new Error( 'Invalid license' );
			}
			return value;
		}
		case 'name': {
			// Remove HTML tags to prevent XSS
			value = value.replace( /<[^>]*>/g, '' );
			if ( ! value.trim() ) {
				throw new Error( 'Invalid name' );
			}
			return value.trim();
		}
		default:
			return value;
	}
}

/**
 * Load configuration from JSON file
 * @param configPath
 */
function loadConfig( configPath ) {
	try {
		const absolutePath = path.isAbsolute( configPath )
			? configPath
			: path.resolve( process.cwd(), configPath );

		if ( ! fs.existsSync( absolutePath ) ) {
			throw new Error(
				`Configuration file not found: ${ absolutePath }`
			);
		}

		const configContent = fs.readFileSync( absolutePath, 'utf8' );
		const config = JSON.parse( configContent );

		// Deprecation mapping: map old field names to new ones for backward compatibility
		const deprecationWarnings = [];

		if (config.theme_slug && !config.slug) {
			config.slug = config.theme_slug;
			deprecationWarnings.push('Field "theme_slug" is deprecated; use "slug" instead');
		}

		if (config.theme_name && !config.name) {
			config.name = config.theme_name;
			deprecationWarnings.push('Field "theme_name" is deprecated; use "name" instead');
		}

		// Log deprecation warnings if any
		deprecationWarnings.forEach(msg => {
			console.warn(`⚠ Deprecation: ${msg}`);
		});

		// Validate against schema
		if ( ! validateAgainstSchema( config ) ) {
			throw new Error( 'Configuration failed schema validation' );
		}

		// Validate required fields (backup validation) - accept both old and new names
		if (
			! (config.theme_slug || config.slug) ||
			! (config.theme_name || config.name) ||
			! config.author ||
			! config.theme_uri
		) {
			throw new Error(
				'Configuration must include slug, name, author and theme_uri'
			);
		}

		// Logging removed for lint compliance
		console.log(
			`✓ Loaded configuration from ${ path.basename( absolutePath ) }`
		);
		return config;
	} catch ( error ) {
		throw new Error( `Failed to load configuration: ${ error.message }` );
	}
}

/**
 * Flatten nested config object to mustache variables
 * @param config
 * @param prefix
 */
function flattenConfig( config, prefix = '' ) {
	const flattened = {};

	for ( const [ key, value ] of Object.entries( config ) ) {
		const newKey = prefix ? `${ prefix }_${ key }` : key;

		if ( value && typeof value === 'object' && ! Array.isArray( value ) ) {
			Object.assign( flattened, flattenConfig( value, newKey ) );
		} else if ( Array.isArray( value ) ) {
			// Skip arrays for now - these are structural config, not mustache variables
			continue;
		} else {
			flattened[ newKey ] = value;
		}
	}

	return flattened;
}

function showHelp() {
	const helpText = `
WordPress Block Theme Generator
================================

Generate a custom WordPress block theme from the theme-template/ folder.

USAGE:
  JSON Config Mode (Recommended):
    node bin/generate-theme.js --config theme-config.json

  CLI Mode:
    node bin/generate-theme.js --slug SLUG --name "NAME" --author "AUTHOR" --theme_uri "URL" [OPTIONS]

  Help:
    node bin/generate-theme.js --help

MODES:

  1. JSON Config Mode (Recommended for complex themes)
     Create a theme-config.json file based on scripts/fixtures/theme-config.template.json

     Example:
       cp scripts/fixtures/theme-config.template.json my-theme-config.json
       # Edit my-theme-config.json with your values
       node bin/generate-theme.js --config my-theme-config.json

  2. CLI Mode (Quick generation with minimal customization)
     Pass arguments directly via command line

     Example:
       node bin/generate-theme.js \\
         --slug tour-operator \\
         --name "Tour Operator" \\
         --author "LightSpeed" \\
         --author_uri "https://developer.lsdev.biz" \\
         --theme_uri "https://developer.lsdev.biz/themes/tour-operator"

REQUIRED ARGUMENTS (CLI Mode):
  --slug SLUG              Theme slug (lowercase, hyphens only)
  --name "NAME"            Theme display name
  --author "AUTHOR"        Author/organization name
  --theme_uri "URL"        Theme homepage URL (Theme URI in style.css)

OPTIONAL ARGUMENTS (CLI Mode):
  --description "TEXT"     Theme description
  --author_uri "URL"       Author website URL
  --version "X.Y.Z"        Starting version (default: 1.0.0)
  --min_wp_version "X.Y"   Min WordPress version (default: 7.1)
  --tested_wp_version "X.Y" Tested WordPress version (default: 7.1)
  --min_php_version "X.Y"  Min PHP version (default: 8.0)

CONFIGURATION FILE FORMAT:
  See scripts/fixtures/theme-config.template.json for full schema
  See theme-config.example.json for a complete example

  JSON config supports:
    - Core identity (slug, name, author, etc.)
    - Design system (colors, typography, spacing)
    - Theme structure (templates, patterns, style variations)
    - Features (editor styles, post thumbnails, etc.)
    - Content strings (excerpt settings, copyright, etc.)

EXAMPLES:

  Generate from config file:
    node bin/generate-theme.js --config theme-config.json

  Quick CLI generation:
    node bin/generate-theme.js \\
      --slug my-theme \\
      --name "My Theme" \\
      --author "Jane Developer" \\
      --author_uri "https://jane.dev" \\
      --theme_uri "https://jane.dev/my-theme"

  Override config with CLI:
    node bin/generate-theme.js \\
      --config theme-config.json \\
      --version "2.0.0"

TEMPLATE:
  All generated files come from theme-template/. Edit that folder to change
  what a generated theme contains.

OUTPUT:
  ./output-theme/<slug>/ (relative to the current working directory)
  --output FOLDER          Write the theme to FOLDER instead, for example
                           --output ~/Studio/my-site/wp-content/themes/my-theme
                           (the folder must not exist yet)

POST-GENERATION:
  cd output-theme/<slug>
  npm install
  composer install
  npm run start

For more information, see:
  - docs/GENERATE_THEME.md
  - .github/instructions/generate-theme.instructions.md
`;

	console.log( helpText );
}

/**
 * Escape a value for use inside a JSON string, so a font stack such as
 * "Argesta Display", Georgia, serif keeps theme.json valid.
 *
 * @param {string} value Placeholder value.
 * @return {string} The value with quotes, backslashes and control characters escaped.
 */
function escapeJsonString( value ) {
	return JSON.stringify( String( value ) ).slice( 1, -1 );
}

/**
 * Replace every placeholder in a file's content.
 *
 * @param {string}  content File content.
 * @param {boolean} json    True for JSON files: values are escaped for JSON strings.
 * @return {string} The content with placeholders replaced.
 */
function replacePlaceholders( content, json = false ) {
	let result = content;
	const escape = json ? escapeJsonString : ( value ) => value;

	// First pass: replace standard placeholders
	for ( const [ key, value ] of Object.entries( placeholders ) ) {
		result = result.split( key ).join( escape( value ) );
	}

	// Single pass: handle all placeholder formats with optional filters
	result = result.replace(
		/\{\{([^}|]+)(\|([^}]+))?\}\}/g,
		( match, varName, filterPart, filterName ) => {
			const key = `{{${ varName }}}`;
			const value = placeholders[ key ];

			if ( ! value ) {
				return match;
			}

			// Apply filter if present
			if ( filterName ) {
				switch ( filterName.trim() ) {
					case 'upper':
						return value.toUpperCase().replace( /-/g, '_' );
					case 'snakeCase':
						return value.toLowerCase().replace( /-/g, '_' );
					case 'phpCase':
						return value.toLowerCase().replace( /-/g, '_' );
					case 'pascalCase':
						return value
							.split( '-' )
							.map(
								( part ) =>
									part.charAt( 0 ).toUpperCase() +
									part.slice( 1 )
							)
							.join( '' );
					case 'camelCase': {
						const parts = value.split( '-' );
						return (
							parts[ 0 ] +
							parts
								.slice( 1 )
								.map(
									( part ) =>
										part.charAt( 0 ).toUpperCase() +
										part.slice( 1 )
								)
								.join( '' )
						);
					}
					default:
						return value;
				}
			}

			return escape( value );
		}
	);

	return result;
}

function toPackageVendor( value ) {
	const vendor = value
		.toLowerCase()
		.replace( /[^a-z0-9]+/g, '-' )
		.replace( /^-+|-+$/g, '' );
	return vendor || 'theme-vendor';
}

/**
 * Add the accent font family to theme.json, only when the config sets one.
 * A theme gets an accent font when its design uses a third family, so the
 * template has none by default.
 *
 * @param {string} destRoot Generated theme folder.
 */
function addAccentFont( destRoot ) {
	const family = accentFont.family;
	if ( ! family ) {
		return;
	}
	const themeJsonPath = path.join( destRoot, 'theme.json' );
	const themeJson = JSON.parse( fs.readFileSync( themeJsonPath, 'utf8' ) );
	const families = themeJson.settings.typography.fontFamilies;
	const accent = {
		slug: 'accent',
		fontFamily: family,
		name:
			accentFont.name ||
			family.split( ',' )[ 0 ].replace( /["']/g, '' ).trim(),
	};
	const monospace = families.findIndex(
		( item ) => item.slug === 'monospace'
	);
	families.splice(
		monospace === -1 ? families.length : monospace,
		0,
		accent
	);
	fs.writeFileSync(
		themeJsonPath,
		`${ JSON.stringify( themeJson, null, '\t' ) }\n`
	);
}

function updateMetadataFiles( destRoot ) {
	// package.json metadata alignment
	const pkgPath = path.join( destRoot, 'package.json' );
	if ( fs.existsSync( pkgPath ) ) {
		try {
			const pkg = JSON.parse( fs.readFileSync( pkgPath, 'utf8' ) );
			pkg.name = placeholders[ '{{theme_slug}}' ];
			pkg.version = placeholders[ '{{version}}' ];
			pkg.author = placeholders[ '{{author}}' ];
			pkg.license = placeholders[ '{{license}}' ];
			pkg.homepage = placeholders[ '{{theme_uri}}' ];
			pkg.repository = pkg.repository || {};
			pkg.repository.url = placeholders[ '{{theme_repo_url}}' ];
			pkg.bugs = pkg.bugs || {};
			pkg.bugs.url = `${ placeholders[ '{{theme_repo_url}}' ] }/issues`;
			pkg.themeMeta = pkg.themeMeta || {};
			pkg.themeMeta.updated = new Date().toISOString().slice( 0, 10 );
			fs.writeFileSync(
				pkgPath,
				JSON.stringify( pkg, null, '\t' ) + '\n'
			);
			// Logging removed for lint compliance
		} catch {
			// Logging removed for lint compliance
		}
	}

	// composer.json metadata alignment
	const composerPath = path.join( destRoot, 'composer.json' );
	if ( fs.existsSync( composerPath ) ) {
		try {
			const composer = JSON.parse(
				fs.readFileSync( composerPath, 'utf8' )
			);
			const vendor = toPackageVendor( placeholders[ '{{author}}' ] );
			composer.name = `${ vendor }/${ placeholders[ '{{theme_slug}}' ] }`;
			composer.version = placeholders[ '{{version}}' ];
			composer.description =
				composer.description ||
				`WordPress block theme: ${ placeholders[ '{{theme_name}}' ] }`;
			composer.authors = [
				{
					name: placeholders[ '{{author}}' ],
					homepage: placeholders[ '{{author_uri}}' ],
				},
			];
			fs.writeFileSync(
				composerPath,
				JSON.stringify( composer, null, '\t' ) + '\n'
			);
			// Logging removed for lint compliance
		} catch {
			// Logging removed for lint compliance
		}
	}

	// Update style.css header placeholders (ensure header values reflect provided placeholders)
	const stylePath = path.join( destRoot, 'style.css' );
	if ( fs.existsSync( stylePath ) ) {
		try {
			let styleContent = fs.readFileSync( stylePath, 'utf8' );

			// Replace common header fields with provided values
			styleContent = styleContent.replace(
				/Theme Name:.*$/m,
				`Theme Name: ${ placeholders[ '{{theme_name}}' ] }`
			);
			styleContent = styleContent.replace(
				/Theme URI:.*$/m,
				`Theme URI: ${ placeholders[ '{{theme_uri}}' ] }`
			);
			styleContent = styleContent.replace(
				/Author:.*$/m,
				`Author: ${ placeholders[ '{{author}}' ] }`
			);
			styleContent = styleContent.replace(
				/Author URI:.*$/m,
				`Author URI: ${ placeholders[ '{{author_uri}}' ] }`
			);
			styleContent = styleContent.replace(
				/Description:.*$/m,
				`Description: ${ placeholders[ '{{description}}' ] }`
			);
			styleContent = styleContent.replace(
				/Version:.*$/m,
				`Version: ${ placeholders[ '{{version}}' ] }`
			);
			styleContent = styleContent.replace(
				/Requires at least:.*$/m,
				`Requires at least: ${ placeholders[ '{{min_wp_version}}' ] }`
			);
			styleContent = styleContent.replace(
				/Tested up to:.*$/m,
				`Tested up to: ${ placeholders[ '{{tested_wp_version}}' ] }`
			);
			styleContent = styleContent.replace(
				/Requires PHP:.*$/m,
				`Requires PHP: ${ placeholders[ '{{min_php_version}}' ] }`
			);
			styleContent = styleContent.replace(
				/License:.*$/m,
				`License: ${ placeholders[ '{{license}}' ] }`
			);
			styleContent = styleContent.replace(
				/License URI:.*$/m,
				`License URI: ${ placeholders[ '{{license_uri}}' ] }`
			);
			styleContent = styleContent.replace(
				/Text Domain:.*$/m,
				`Text Domain: ${ placeholders[ '{{theme_slug}}' ] }`
			);

			// Replace any remaining mustache tokens in the file body
			styleContent = replacePlaceholders( styleContent );

			fs.writeFileSync( stylePath, styleContent, 'utf8' );
		} catch {
			// Ignore style update errors to avoid blocking generation
		}
	}
}

// Local build/dependency artefacts that may exist inside theme-template/ but never belong in a generated theme
const IGNORED_ENTRIES = [
	'node_modules',
	'vendor',
	'build',
	'dist',
	'.DS_Store',
];

/**
 * Load and parse .mustacheignore file
 * Returns an array of unrendered paths relative to theme-template/
 */
function loadMustacheIgnore() {
	const ignoreFilePath = path.join( templateDir, '.mustacheignore' );
	const unrenderedPaths = [];

	if ( ! fs.existsSync( ignoreFilePath ) ) {
		return unrenderedPaths;
	}

	try {
		const content = fs.readFileSync( ignoreFilePath, 'utf8' );
		content
			.split( '\n' )
			.map( ( line ) => line.trim() )
			.filter( ( line ) => line && ! line.startsWith( '#' ) )
			.forEach( ( line ) => {
				unrenderedPaths.push( line.replace( /\/$/, '' ) );
			} );
	} catch ( error ) {
		logger.warn( `Failed to load .mustacheignore: ${ error.message }` );
	}

	return unrenderedPaths;
}

// Cache of unrendered paths from .mustacheignore
const unrenderedPaths = loadMustacheIgnore();

/**
 * Check if a file path relative to template-template/ should skip mustache rendering
 * @param relativePath
 */
function isUnrenderedPath( relativePath ) {
	return unrenderedPaths.some(
		( unrenderedPath ) =>
			relativePath === unrenderedPath ||
			relativePath.startsWith( `${ unrenderedPath }/` )
	);
}

function copyAndReplace( src, dest ) {
	const stat = fs.lstatSync( src );
	// Links such as .claude/skills/wp-block-themes -> ../../.agents/skills/wp-block-themes
	// stay links, with the same relative target.
	if ( stat.isSymbolicLink() ) {
		fs.symlinkSync( fs.readlinkSync( src ), dest );
		return;
	}
	if ( stat.isDirectory() ) {
		if ( ! fs.existsSync( dest ) ) {
			fs.mkdirSync( dest );
		}
		for ( const file of fs.readdirSync( src ) ) {
			// Only skip build output at the template root; tests/php/fixtures/build/ ships.
			if (
				file === '.DS_Store' ||
				( src === templateDir && IGNORED_ENTRIES.includes( file ) )
			) {
				continue;
			}
			copyAndReplace(
				path.join( src, file ),
				path.join(
					dest,
					file
						.replace(
							'PLACEHOLDER',
							placeholders[ '{{theme_slug}}' ]
						)
						.replace(
							'{{theme_slug}}',
							placeholders[ '{{theme_slug}}' ]
						)
				)
			);
		}
	} else {
		let content = fs.readFileSync( src, 'utf8' );
		const relativePath = path.relative( templateDir, src );
		// Skip mustache rendering for paths in .mustacheignore
		if ( ! isUnrenderedPath( relativePath ) ) {
			content = replacePlaceholders( content, dest.endsWith( '.json' ) );
		}
		fs.writeFileSync( dest, content );
	}
}

async function main() {
	if ( argMap.help || argMap.h ) {
		showHelp();
		process.exit( 0 );
	}

	const relativeOutput = path.relative( process.cwd(), outputDir ) || '.';

	console.log( `✓ Output location: ${ relativeOutput }/` );

	if ( ! fs.existsSync( templateDir ) ) {
		throw new Error( `Theme template folder not found: ${ templateDir }` );
	}

	if ( fs.existsSync( outputDir ) ) {
		console.error(
			`❌ Error: Output directory ${ relativeOutput } already exists. Remove it or choose another with --output:\n   rm -rf ${ relativeOutput }`
		);
		process.exit( 1 );
	}

	fs.mkdirSync( outputDir, { recursive: true } );

	logger.info(
		`Theme generation started: ${ placeholders[ '{{theme_slug}}' ] }`
	);
	logger.debug( `Output directory: ${ outputDir }` );

	logger.debug( `Template directory: ${ templateDir }` );

	for ( const file of fs.readdirSync( templateDir ) ) {
		if ( IGNORED_ENTRIES.includes( file ) ) {
			continue;
		}
		copyAndReplace(
			path.join( templateDir, file ),
			path.join(
				outputDir,
				file.replace(
					'{{theme_slug}}',
					placeholders[ '{{theme_slug}}' ]
				)
			)
		);
	}

	updateMetadataFiles( outputDir );
	addAccentFont( outputDir );

	logger.info(
		`Theme generation completed successfully: ${ placeholders[ '{{theme_slug}}' ] }`
	);
	await logger.save();

	const themeSlug = placeholders[ '{{theme_slug}}' ];
	const locationMsg = `Location: ${ relativeOutput }/`;
	const cdMsg = `cd ${ relativeOutput }`;
	const installMsg = outputDir.includes(
		`${ path.sep }wp-content${ path.sep }themes${ path.sep }`
	)
		? 'Already in wp-content/themes/'
		: `Copy ${ relativeOutput }/ to wp-content/themes/${ themeSlug }/`;

	console.log(
		`\u2713 Theme generated successfully!\n\n${ locationMsg }\n\nTheme Details:\n  Name: ${ placeholders[ '{{theme_name}}' ] }\n  Slug: ${ placeholders[ '{{theme_slug}}' ] }\n  Author: ${ placeholders[ '{{author}}' ] }\n  Version: ${ placeholders[ '{{version}}' ] }\n\nNext Steps:\n  1. Navigate to theme directory:\n     ${ cdMsg }\n\n  2. Install dependencies:\n     npm install\n     composer install\n\n  3. Start development:\n     npm run start\n\n  4. Build for production:\n     npm run build\n\n  5. Install in WordPress:\n     - ${ installMsg }\n     - Activate in WordPress admin\n\nFor documentation, see:\n  - README.md (theme overview)\n  - DEVELOPMENT.md (development workflow)\n  - docs/ (complete documentation)\n`
	);
}

async function runScript() {
	// Help needs no theme details, so it comes before any validation.
	if ( argMap.help || argMap.h ) {
		showHelp();
		process.exit( 0 );
	}

	let configData = {};

	if ( argMap.config ) {
		const rawConfig = loadConfig( argMap.config );
		configData = flattenConfig( rawConfig );
	}

	Object.keys( argMap ).forEach( ( key ) => {
		if ( key !== 'config' && argMap[ key ] ) {
			configData[ key ] = argMap[ key ];
		}
	} );

	let author = 'Author Name';
	let authorUri = 'https://example.com';
	let themeSlug = 'my-theme';

	try {
		if ( configData.author || argMap.author ) {
			author = sanitizeInput(
				configData.author || argMap.author,
				'name'
			);
		}
	} catch {
		throw new Error( 'Invalid author name provided' );
	}

	try {
		if ( configData.author_uri || argMap.author_uri ) {
			authorUri = sanitizeInput(
				configData.author_uri || argMap.author_uri,
				'url'
			);
		}
	} catch ( e ) {
		if ( e.message === 'protocol' ) {
			throw new Error(
				'Invalid author URI: must start with http:// or https://'
			);
		}
		throw new Error( 'Invalid author URI provided' );
	}

	try {
		if ( configData.theme_slug || argMap.slug ) {
			themeSlug = sanitizeInput(
				configData.theme_slug || argMap.slug,
				'slug'
			);
		}
	} catch {
		throw new Error( 'Invalid theme slug provided' );
	}

	if ( ! ( configData.theme_uri || argMap.theme_uri ) ) {
		throw new Error(
			'Theme URI is required: pass --theme_uri "https://…" or set theme_uri in the config'
		);
	}

	let themeUri;
	try {
		themeUri = sanitizeInput(
			configData.theme_uri || argMap.theme_uri,
			'url'
		);
	} catch {
		throw new Error(
			'Invalid theme URI: must start with http:// or https://'
		);
	}

	placeholders = {
		'{{theme_name}}':
			sanitizeInput( configData.theme_name || argMap.name, 'name' ) ||
			'My Theme',
		'{{theme_slug}}': themeSlug,
		'{{description}}':
			sanitizeInput(
				configData.description || argMap.description,
				'text'
			) || 'A WordPress block theme.',
		'{{author}}': author,
		'{{author_uri}}': authorUri,
		'{{version}}':
			sanitizeInput( configData.version || argMap.version, 'version' ) ||
			'1.0.0',
		'{{theme_uri}}': themeUri,
		'{{min_wp_version}}':
			sanitizeInput(
				configData.min_wp_version || argMap.min_wp_version,
				'version'
			) || '7.1',
		'{{tested_wp_version}}':
			sanitizeInput(
				configData.tested_wp_version || argMap.tested_wp_version,
				'version'
			) || '7.1',
		'{{min_php_version}}':
			sanitizeInput(
				configData.min_php_version || argMap.min_php_version,
				'version'
			) || '8.0',
		'{{license}}':
			sanitizeInput( configData.license || argMap.license, 'license' ) ||
			'GPL-2.0-or-later',
		'{{license_uri}}':
			sanitizeInput(
				configData.license_uri || argMap.license_uri,
				'url'
			) || 'https://www.gnu.org/licenses/gpl-2.0.html',
		'{{theme_repo_url}}':
			sanitizeInput(
				configData.theme_repo_url ||
					configData.urls_theme_repo_url ||
					argMap.theme_repo_url,
				'url'
			) ||
			`https://github.com/${ author.toLowerCase().replace( /[^a-z0-9]+/g, '' ) }/${ themeSlug }`,
		'{{support_url}}':
			configData.urls_support_url ||
			`https://wordpress.org/support/theme/${ themeSlug }`,
		'{{docs_url}}': configData.urls_docs_url || '',
		'{{changelog_url}}': configData.urls_changelog_url || '',
		'{{security_email}}':
			configData.emails_security_email ||
			`security@${ authorUri.replace( /^https?:\/\/(www\.)?/, '' ).split( '/' )[ 0 ] }`,
		'{{contact_email}}': `contact@${ authorUri.replace( /^https?:\/\/(www\.)?/, '' ).split( '/' )[ 0 ] }`,
		'{{year}}': new Date().getFullYear().toString(),
		'{{primary_color}}':
			configData.design_system_colors_primary_color || '#0073aa',
		'{{secondary_color}}':
			configData.design_system_colors_secondary_color || '#005177',
		'{{background_color}}':
			configData.design_system_colors_background_color || '#ffffff',
		'{{text_color}}':
			configData.design_system_colors_text_color || '#1a1a1a',
		'{{accent_color}}':
			configData.design_system_colors_accent_color || '#ff6b35',
		'{{neutral_color}}':
			configData.design_system_colors_neutral_color || '#6c757d',
		'{{heading_font_family}}':
			configData.design_system_typography_heading_font_family ||
			"system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
		'{{heading_font_name}}':
			configData.design_system_typography_heading_font_name ||
			'System Font',
		'{{body_font_family}}':
			configData.design_system_typography_body_font_family ||
			"system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
		'{{body_font_name}}':
			configData.design_system_typography_body_font_name || 'System Font',
		'{{monospace_font_family}}':
			configData.design_system_typography_mono_font_family ||
			"Menlo, Monaco, Consolas, 'Courier New', monospace",
		'{{monospace_font_name}}':
			configData.design_system_typography_mono_font_name ||
			'System Monospace',
		'{{heading_font_weight}}':
			configData.design_system_typography_heading_font_weight || '700',
		'{{body_line_height}}':
			configData.design_system_typography_body_line_height || '1.6',
		'{{heading_line_height}}':
			configData.design_system_typography_heading_line_height || '1.2',
		'{{button_font_weight}}':
			configData.design_system_typography_button_font_weight || '600',
		'{{site_title_font_weight}}':
			configData.design_system_typography_site_title_font_weight || '700',
		'{{content_width_px}}':
			configData.design_system_layout_content_width || '720px',
		'{{wide_width_px}}':
			configData.design_system_layout_wide_width || '1200px',
		'{{content_width_num}}': String(
			configData.design_system_layout_content_width || 720
		).replace( /[^\d]/g, '' ),
		'{{button_border_radius}}':
			configData.content_button_border_radius || '4px',
		'{{excerpt_more}}': configData.content_excerpt_more || '...',
		'{{skip_link_text}}':
			configData.content_skip_link_text || 'Skip to content',
		'{{excerpt_length}}': configData.content_excerpt_length || '55',
		'{{thumbnail_width}}': configData.images_thumbnail_width || '150',
		'{{thumbnail_height}}': configData.images_thumbnail_height || '150',
		'{{featured_image_width}}':
			configData.images_featured_image_width || '1200',
		'{{featured_image_height}}':
			configData.images_featured_image_height || '630',
		'{{gallery_image_width}}':
			configData.images_gallery_image_width || '800',
		'{{gallery_image_height}}':
			configData.images_gallery_image_height || '600',
		'{{logo_width}}': configData.images_logo_width || '250',
		'{{logo_height}}': configData.images_logo_height || '100',
		'{{archive_excerpt_length}}':
			configData.content_archive_excerpt_length || '40',
	};

	// Keep each palette ramp aligned with its configured center color.
	for ( const [ name, center ] of [
		[ 'primary', placeholders[ '{{primary_color}}' ] ],
		[ 'neutral', placeholders[ '{{neutral_color}}' ] ],
		[ 'brand', placeholders[ '{{secondary_color}}' ] ],
		[ 'cta', placeholders[ '{{accent_color}}' ] ],
	] ) {
		for ( const [ step, color ] of Object.entries(
			colorRamp( center, name === 'neutral' )
		) ) {
			placeholders[ `{{${ name }_${ step }_color}}` ] = color;
		}
	}

	// Placeholders derived from the values above, or from nested config keys
	// (urls.*, emails.*), which flattenConfig()
	// prefixes. Every {{token}} in theme-template/ must have a value here.
	const themeName = placeholders[ '{{theme_name}}' ];
	const repoUrl = placeholders[ '{{theme_repo_url}}' ];
	const authorDomain = authorUri
		.replace( /^https?:\/\/(www\.)?/, '' )
		.split( '/' )[ 0 ];
	const today = new Date().toISOString().slice( 0, 10 );
	placeholders[ '{{docs_url}}' ] =
		placeholders[ '{{docs_url}}' ] || `${ repoUrl }/wiki`;
	placeholders[ '{{changelog_url}}' ] =
		placeholders[ '{{changelog_url}}' ] ||
		`${ repoUrl }/blob/develop/CHANGELOG.md`;
	Object.assign( placeholders, {
		'{{theme_name_xml}}': themeName
			.replace( /&/g, '&amp;' )
			.replace( /</g, '&lt;' )
			.replace( />/g, '&gt;' )
			.replace( /"/g, '&quot;' ),
		'{{theme_tags}}':
			sanitizeInput( configData.theme_tags, 'text' ) ||
			'full-site-editing, block-patterns, block-styles, wide-blocks, editor-style, style-variations',
		'{{target_audience}}':
			sanitizeInput( configData.target_audience, 'text' ) ||
			'businesses and publishers',
		'{{author_username}}':
			sanitizeInput( configData.author_username, 'text' ) ||
			author.toLowerCase().replace( /[^a-z0-9]+/g, '' ),
		'{{date}}': today,
		'{{created_date}}': today,
		'{{support_email}}':
			configData.emails_support_email || `support@${ authorDomain }`,
		'{{business_email}}':
			configData.emails_business_email || `contact@${ authorDomain }`,
		'{{discord_url}}':
			configData.urls_discord_url || `${ repoUrl }/discussions`,
		'{{premium_support_url}}':
			configData.urls_premium_support_url || authorUri,
		'{{custom_dev_url}}': configData.urls_custom_dev_url || authorUri,
		'{{docs_repo_url}}':
			placeholders[ '{{docs_url}}' ] || `${ repoUrl }/wiki`,
		'{{dark_mode_title}}': 'Dark',
		'{{button_style_primary_title}}': 'Primary',
		'{{button_style_rounded_title}}': 'Rounded',
		'{{heading_style_serif_title}}': 'Serif',
		'{{hero_section_style_title}}': 'Hero section',
		'{{content_section_style_title}}': 'Content section',
	} );
	if ( argMap.author && placeholders[ '{{author}}' ] === 'Author Name' ) {
		throw new Error( 'Invalid author name provided' );
	}

	outputDir = argMap.output
		? path.resolve( process.cwd(), String( argMap.output ) )
		: path.resolve(
				process.cwd(),
				'output-theme',
				placeholders[ '{{theme_slug}}' ]
			);

	accentFont.family =
		configData.design_system_typography_accent_font_family || '';
	accentFont.name =
		configData.design_system_typography_accent_font_name || '';

	await main();
}

( async () => {
	try {
		await runScript();
	} catch ( error ) {
		// Log generation failure
		try {
			logger.error( `Theme generation failed: ${ error.message }` );
			await logger.save();
		} catch ( logError ) {
			// If logging fails, continue with error output
			console.error( '⚠️  Failed to write error log:', logError.message );
		}

		console.error( `❌ Error: ${ error.message }` );
		process.exit( 1 );
	}
} )();
