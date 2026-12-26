<?php
/**
 * PHPUnit Bootstrap for Block Theme Tests
 *
 * Sets up the WordPress testing environment.
 *
 * @package BlockThemeScaffold
 */

// Define test directory.
define( 'TEST_DIR', dirname( __FILE__ ) );

// Load WordPress.
define( 'WP_TESTS_DIR', getenv( 'WP_TESTS_DIR' ) ? getenv( 'WP_TESTS_DIR' ) : '/tmp/wordpress-tests-lib' );
define( 'WP_TESTS_CONFIG_DIR', getenv( 'WP_TESTS_CONFIG_DIR' ) ? getenv( 'WP_TESTS_CONFIG_DIR' ) : WP_TESTS_DIR );

require_once WP_TESTS_DIR . '/includes/functions.php';

function _manually_load_theme() {
	// Load the theme functions.
	require_once TEST_DIR . '/../theme-template/functions.php';
}

tests_add_filter( 'muplugins_loaded', '_manually_load_theme' );

// Load WordPress test suite.
require_once WP_TESTS_DIR . '/includes/bootstrap.php';
