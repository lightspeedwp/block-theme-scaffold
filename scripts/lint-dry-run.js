#!/usr/bin/env node
/**
 * lint-dry-run.js
 * Runs the scaffold tooling's lint checks for pre-release validation.
 *
 * The generated theme's JS, CSS and PHP lint runs in theme-generation.yml,
 * against a theme generated from theme-template/.
 */
const { execSync } = require( 'child_process' );

function run( cmd, label ) {
	try {
		execSync( cmd, { stdio: 'inherit' } );
		console.log( `\u2714 ${ label }` );
	} catch {
		console.error( `\u274c ${ label }` );
		process.exit( 1 );
	}
}

run( 'npm run lint:js', 'JS lint' );
