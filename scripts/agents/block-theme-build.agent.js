// TODO: Add log rotation and environment overrides for build logs.
/**
 * Block Theme Build Agent
 *
 * Orchestrates dependency installation, linting, building, and testing for the
 * WordPress block theme scaffold build workflow.
 *
 * @module scripts/agents/block-theme-build.agent
 */
// Usage: node scripts/agents/block-theme-build.agent.js [--validate]
// --validate skips the install step, for CI where dependencies are installed
// before the agent runs.
//
// The theme itself (in theme-template/) is built by its own toolchain; this
// agent checks the scaffold's tooling at the repository root.

const { execSync } = require( 'child_process' );

function run( cmd ) {
	console.log( `$ ${ cmd }` );
	execSync( cmd, { stdio: 'inherit' } );
}

function main() {
	const validateOnly = process.argv.includes( '--validate' );
	console.log( 'Block theme build agent starting...' );

	// 1. Install dependencies
	if ( ! validateOnly ) {
		run( 'npm ci' );
	}

	// 2. Lint
	run( 'npm run lint' );

	// 3. Test
	run( 'npm test' );

	// 4. Report success
	console.log(
		'Block theme build agent completed successfully. All steps completed successfully.'
	);
}

module.exports = {
	main,
	run,
};

if ( require.main === module ) {
	main();
}
