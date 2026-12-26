/**
 * Typed access to the generator engine (scripts/generate-theme.js) for the
 * MCP modules.
 *
 * The engine is CommonJS JavaScript; this is the one place the MCP code
 * imports it, so its types are declared once.
 */

export type ThemeConfig = Record< string, unknown >;

/** A diagnostic writer, or false for none. */
export type Output = ( ( level: string, message: string ) => void ) | false;

export interface GenerateOptions {
	inPlace?: boolean;
	outputDir?: string;
	outputBaseDir?: string;
	force?: boolean;
	now?: () => Date;
	logFile?: string;
	output?: Output;
}

export interface SchemaProperty {
	type?: string | string[];
	description?: string;
	[ rule: string ]: unknown;
}

export interface ConfigSchema {
	required?: string[];
	properties: Record< string, SchemaProperty >;
}

export interface SchemaError {
	instancePath?: string;
	message?: string;
}

interface Engine {
	generateTheme: (
		config: ThemeConfig,
		options?: GenerateOptions | boolean
	) => string;
	applyDefaults: (
		config: ThemeConfig,
		now?: Date
	) => Record< string, unknown >;
	validateConfig: ( config: Record< string, unknown > ) => {
		valid: boolean;
		errors: SchemaError[] | null;
	};
	loadSchema: () => ConfigSchema;
}

let engine: Engine | null = null;

function getEngine(): Engine {
	if ( ! engine ) {
		try {
			engine = require( '../generate-theme.js' ) as Engine;
		} catch ( error ) {
			throw new Error(
				`Failed to load theme generator: ${ ( error as Error ).message }`
			);
		}
	}
	return engine;
}

export const generateTheme = ( config: ThemeConfig, options?: GenerateOptions | boolean ) =>
	getEngine().generateTheme( config, options );
export const applyDefaults = ( config: ThemeConfig, now?: Date ) =>
	getEngine().applyDefaults( config, now );
export const validateConfig = ( config: Record< string, unknown > ) =>
	getEngine().validateConfig( config );
export const loadSchema = () => getEngine().loadSchema();
