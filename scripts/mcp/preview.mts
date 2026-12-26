/**
 * Preview generation for theme generation MCP.
 *
 * Stages generated theme files, compares with destination, and handles
 * approval binding for safe generation. Implements the safety model from
 * docs/MCP-THEME-GENERATION.md: approval binding, file comparison, staging.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';

import { CODES, GenerationError } from './errors.mts';
import { generateTheme, type ThemeConfig } from './generator.mts';

export type Action = 'create' | 'overwrite' | 'unchanged';

export interface PathState {
	type: 'missing' | 'file' | 'dir' | 'symlink' | 'other';
	hash: string | null;
}

export interface PlannedFile {
	path: string;
	type: 'file' | 'dir' | 'symlink';
	action: Action;
	state: PathState;
}

export interface ApprovalRequest {
	previewId: string;
	approvalHash: string;
	approved: boolean;
}

export interface Clock {
	now?: () => Date;
}

export interface StoredPreview {
	previewId: string;
	config: ThemeConfig;
	destination: string;
	stagedTheme: string;
	files: PlannedFile[];
	createParent: boolean;
	destinationExisted: boolean;
	approvalHash: string;
	approvalTime: Date;
	logFile: string;
}

// In-memory preview storage (staging previews between preview and generate calls).
const storedPreviews = new Map< string, StoredPreview >();

/**
 * Describe a filesystem path's state: type and content hash (for files only).
 *
 * @param filePath Path to describe.
 * @return State.
 */
export function describePath( filePath: string ): PathState {
	try {
		const stat = fs.lstatSync( filePath );
		if ( stat.isDirectory() ) {
			return { type: 'dir', hash: null };
		}
		if ( stat.isSymbolicLink() ) {
			return { type: 'symlink', hash: null };
		}
		if ( stat.isFile() ) {
			const content = fs.readFileSync( filePath );
			const hash = crypto
				.createHash( 'sha256' )
				.update( content )
				.digest( 'hex' );
			return { type: 'file', hash };
		}
		return { type: 'other', hash: null };
	} catch {
		return { type: 'missing', hash: null };
	}
}

/**
 * Compare two path states for equality.
 *
 * @param a First state.
 * @param b Second state.
 * @return True if states match.
 */
export function sameState( a: PathState, b: PathState ): boolean {
	if ( a.type !== b.type ) {
		return false;
	}
	if ( a.type === 'file' && b.type === 'file' ) {
		return a.hash === b.hash;
	}
	return true;
}

/**
 * Generate theme files and stage them in a temp folder.
 *
 * @param config Theme configuration.
 * @return Staging folder path.
 */
async function stageThemeFiles( config: ThemeConfig ): Promise< string > {
	const stagingBase = path.join( tmpdir(), 'theme-mcp-staging' );
	fs.mkdirSync( stagingBase, { recursive: true } );
	const stagingFolder = path.join(
		stagingBase,
		`theme-${ Date.now() }-${ Math.random().toString( 36 ).slice( 2, 8 ) }`
	);
	fs.mkdirSync( stagingFolder );

	try {
		await generateTheme( config, {
			outputDir: stagingFolder,
			inPlace: true,
		} );
	} catch ( error ) {
		// Clean up on failure
		fs.rmSync( stagingFolder, { recursive: true, force: true } );
		throw new GenerationError(
			CODES.STAGING_FAILED,
			`Failed to stage theme: ${ ( error as Error ).message }`,
			{ config, stagingFolder }
		);
	}

	return stagingFolder;
}

/**
 * Walk a folder and list all files, directories, and symlinks.
 *
 * @param folder Folder to scan.
 * @return Array of relative paths.
 */
function walkFolder( folder: string ): string[] {
	const results: string[] = [];

	function walk( current: string, relative: string ) {
		const entries = fs.readdirSync( current, { withFileTypes: true } );
		for ( const entry of entries ) {
			const fullPath = path.join( current, entry.name );
			const relPath = relative
				? path.join( relative, entry.name )
				: entry.name;

			if ( entry.isDirectory() ) {
				results.push( relPath );
				walk( fullPath, relPath );
			} else {
				results.push( relPath );
			}
		}
	}

	walk( folder, '' );
	return results;
}

/**
 * Compare staged theme with destination to determine file actions.
 *
 * @param stagedTheme Staged theme folder.
 * @param destination Destination folder (may not exist).
 * @return Planned files with actions.
 */
function compareFiles(
	stagedTheme: string,
	destination: string
): PlannedFile[] {
	const destinationExists = fs.existsSync( destination );
	const staged = new Set( walkFolder( stagedTheme ) );
	const existing = destinationExists
		? new Set( walkFolder( destination ) )
		: new Set< string >();

	const files: PlannedFile[] = [];

	// Files from staged theme
	for ( const relPath of staged ) {
		const stagedPath = path.join( stagedTheme, relPath );
		const destPath = path.join( destination, relPath );
		const stat = fs.lstatSync( stagedPath );

		let type: 'file' | 'dir' | 'symlink' = 'file';
		if ( stat.isDirectory() ) {
			type = 'dir';
		} else if ( stat.isSymbolicLink() ) {
			type = 'symlink';
		}

		const state = describePath( destPath );
		const action: Action = existing.has( relPath ) ? 'overwrite' : 'create';

		files.push( {
			path: relPath,
			type,
			action,
			state,
		} );
	}

	// Existing files not in staged (marked unchanged for safety)
	for ( const relPath of existing ) {
		if ( ! staged.has( relPath ) ) {
			files.push( {
				path: relPath,
				type: 'file',
				action: 'unchanged',
				state: describePath( path.join( destination, relPath ) ),
			} );
		}
	}

	return files.sort( ( a, b ) => a.path.localeCompare( b.path ) );
}

/**
 * Compute an approval hash for a preview.
 *
 * @param preview Preview data.
 * @return Hash for approval binding.
 */
function computeApprovalHash(
	preview: Omit< StoredPreview, 'approvalHash' | 'approvalTime' >
): string {
	const data = {
		previewId: preview.previewId,
		config: preview.config,
		destination: preview.destination,
		files: preview.files.map( ( f ) => ( {
			path: f.path,
			action: f.action,
		} ) ),
	};
	return crypto
		.createHash( 'sha256' )
		.update( JSON.stringify( data ) )
		.digest( 'hex' );
}

/**
 * Create a preview: stage files, compare, and store for approval.
 *
 * @param config      Theme configuration.
 * @param destination Destination folder (defaults to generated-themes/<slug> in scaffold).
 * @return Preview data with approval hash.
 */
export async function createPreview(
	config: ThemeConfig,
	destination?: string
): Promise< Omit< StoredPreview, 'approvalTime' > > {
	// Determine destination
	const destPath =
		destination ||
		path.join(
			process.cwd(),
			'generated-themes',
			String( config.theme_slug )
		);

	// Stage files
	const stagedTheme = await stageThemeFiles( config );

	try {
		// Compare files
		const files = compareFiles( stagedTheme, destPath );

		// Create preview
		const previewId = `preview-${ Date.now() }-${ Math.random().toString( 36 ).slice( 2, 8 ) }`;
		const logFile = path.join(
			path.dirname( destPath ),
			`.mcp-logs/${ previewId }.log`
		);

		const preview: Omit< StoredPreview, 'approvalTime' > = {
			previewId,
			config,
			destination: destPath,
			stagedTheme,
			files,
			createParent: ! fs.existsSync( path.dirname( destPath ) ),
			destinationExisted: fs.existsSync( destPath ),
			approvalHash: '', // Computed below
			logFile,
		};

		preview.approvalHash = computeApprovalHash( preview );

		// Store preview
		storedPreviews.set( previewId, {
			...preview,
			approvalTime: new Date(),
		} );

		return preview;
	} catch ( error ) {
		// Clean up on failure
		fs.rmSync( stagedTheme, { recursive: true, force: true } );
		throw error;
	}
}

/**
 * Assert that a stored preview is still current (not expired).
 *
 * @param preview Preview to check.
 */
export function assertPreviewCurrent( preview: StoredPreview ): void {
	const ageMs = Date.now() - preview.approvalTime.getTime();
	const maxAgeMs = 1000 * 60 * 60; // 1 hour

	if ( ageMs > maxAgeMs ) {
		throw new GenerationError(
			CODES.STALE_PREVIEW,
			`Preview is too old: ${ Math.round( ageMs / 1000 / 60 ) } minutes`,
			{ previewId: preview.previewId }
		);
	}
}

/**
 * Get an approved preview for generation.
 *
 * @param request Preview ID, approval hash, and approved flag.
 * @param options Clock for time checks.
 * @return Stored preview.
 */
export function getApprovedPreview(
	request: ApprovalRequest,
	options: Clock = {}
): StoredPreview {
	if ( ! request.approved ) {
		throw new GenerationError(
			CODES.APPROVAL_MISMATCH,
			'Preview was not approved by the user',
			{ previewId: request.previewId }
		);
	}

	const preview = storedPreviews.get( request.previewId );
	if ( ! preview ) {
		throw new GenerationError(
			CODES.PREVIEW_NOT_FOUND,
			`Preview not found: ${ request.previewId }`,
			{ previewId: request.previewId }
		);
	}

	// Verify approval hash
	if ( preview.approvalHash !== request.approvalHash ) {
		throw new GenerationError(
			CODES.APPROVAL_MISMATCH,
			'Approval hash does not match the preview',
			{
				previewId: request.previewId,
				expected: preview.approvalHash,
				provided: request.approvalHash,
			}
		);
	}

	assertPreviewCurrent( preview );
	return preview;
}

/**
 * Discard a preview and clean up its staging folder.
 *
 * @param previewId Preview ID.
 */
export function discardPreview( previewId: string ): void {
	const preview = storedPreviews.get( previewId );
	if ( preview ) {
		fs.rmSync( preview.stagedTheme, { recursive: true, force: true } );
		storedPreviews.delete( previewId );
	}
}
