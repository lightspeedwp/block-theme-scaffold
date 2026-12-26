/**
 * Typed access to the generator library for the MCP modules.
 *
 * Re-exports from loader.mts, which wraps generate-theme.js as a library.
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

// Re-export library functions from loader.mts
export {
	generateTheme,
	applyDefaults,
	validateConfig,
	loadSchema,
} from './loader.mts';
