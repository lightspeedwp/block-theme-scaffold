#!/usr/bin/env node
/**
 * Local MCP server for theme generation.
 *
 * Exposes discover, validate_config, preview and generate over stdio for
 * Claude Desktop and Claude Code. The contract is in docs/MCP-THEME-GENERATION.md.
 *
 * Run: node scripts/mcp/server.mts (Node 24.18+ runs it directly, stripping
 * the types, so it uses only erasable TypeScript syntax).
 */

import { McpServer } from '@modelcontextprotocol/server';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod';

import pkg from '../../package.json' with { type: 'json' };
import { describeConfiguration, validateConfiguration } from './config.mts';
import { CODES, GenerationError } from './errors.mts';
import { generateFromPreview } from './merge.mts';
import { createPreview } from './preview.mts';

export interface ToolResult {
	[ key: string ]: unknown;
	isError?: boolean;
	content: { type: 'text'; text: string }[];
}

/**
 * A successful tool result.
 *
 * @param value Result.
 * @return MCP tool result.
 */
function ok( value: unknown ): ToolResult {
	return {
		content: [ { type: 'text', text: JSON.stringify( value, null, 2 ) } ],
	};
}

/**
 * Run a tool body and turn errors into contract error results.
 *
 * @param body Tool body (can be async).
 * @return MCP tool result.
 */
export async function run( body: () => unknown | Promise< unknown > ): Promise< ToolResult > {
	try {
		return ok( await Promise.resolve( body() ) );
	} catch ( error ) {
		const known =
			error instanceof GenerationError
				? error
				: new GenerationError(
						CODES.INTERNAL,
						( error as Error ).message,
						{}
					);
		if ( ! ( error instanceof GenerationError ) ) {
			process.stderr.write( `${ ( error as Error ).stack }\n` );
		}
		return {
			isError: true,
			content: [
				{
					type: 'text',
					text: JSON.stringify( { error: known.toJSON() }, null, 2 ),
				},
			],
		};
	}
}

const configSchema = z
	.record( z.string(), z.unknown() )
	.describe(
		'Theme configuration. Requires theme_slug, theme_name, author and theme_uri; call discover for every field.'
	);

/**
 * Build the server with its four tools.
 *
 * @return Server.
 */
export function createServer(): McpServer {
	const server = new McpServer( {
		name: 'block-theme-scaffold',
		version: pkg.version,
	} );

	server.registerTool(
		'discover',
		{
			title: 'Describe theme configuration',
			description:
				'Describe every configuration field the block theme generator accepts, with the defaults it really applies and the limits. Read-only.',
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async () => run( () => describeConfiguration() )
	);

	server.registerTool(
		'validate_config',
		{
			title: 'Validate theme configuration',
			description:
				'Validate a theme configuration without generating anything. Returns valid, errors, warnings and the normalised configuration with each value marked supplied, derived or default. Read-only.',
			inputSchema: { config: configSchema },
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async ( { config } ) => run( () => validateConfiguration( config ) )
	);

	server.registerTool(
		'preview',
		{
			title: 'Preview theme generation',
			description:
				'Generate the theme into a private staging folder and report exactly what generate would do to the destination: every file marked create, overwrite, unchanged or conflict, the files left alone, and the process effects. Side effects: writes a staging folder under the system temporary folder and writes a log in the scaffold. Never writes the destination. Tell the person about these effects before calling. Then show them the destination, the configuration and the file changes, and ask for their explicit approval before calling generate. destination is the final theme folder (absolute path, or ~/...); omit it for generated-themes/<slug> in the scaffold.',
			inputSchema: {
				config: configSchema,
				destination: z
					.string()
					.optional()
					.describe(
						'Final folder for the theme files. Omit for the default.'
					),
			},
			annotations: {
				readOnlyHint: false,
				destructiveHint: false,
				idempotentHint: false,
				openWorldHint: false,
			},
		},
		async ( { config, destination } ) =>
			run( () =>
				createPreview( config, destination )
			)
	);

	server.registerTool(
		'generate',
		{
			title: 'Generate theme from an approved preview',
			description:
				'Write an approved preview into its destination. Call only after the person has explicitly approved that exact preview; never infer approval. Overwrites the files the preview marked overwrite (backing each one up first), creates the ones marked create, never deletes anything and never touches Git or unrelated files. Fails with STALE_PREVIEW if the destination changed since the preview, and with CONFLICT if the preview had conflicts.',
			inputSchema: {
				previewId: z.string().describe( 'previewId from preview.' ),
				approvalHash: z
					.string()
					.describe( 'approvalHash from the same preview.' ),
				approved: z
					.boolean()
					.describe(
						'True only when the person approved this preview.'
					),
			},
			annotations: {
				readOnlyHint: false,
				destructiveHint: true,
				idempotentHint: false,
				openWorldHint: false,
			},
		},
		async ( { previewId, approvalHash, approved } ) =>
			run( () =>
				generateFromPreview( {
					previewId,
					approvalHash,
					approved,
				} )
			)
	);

	return server;
}

/**
 * Run the server.
 */
async function main() {
	const server = createServer();
	const transport = new StdioServerTransport();
	await server.connect( transport );
}

main().catch( ( error ) => {
	console.error( 'Server error:', error );
	process.exit( 1 );
} );
