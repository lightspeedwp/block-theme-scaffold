/**
 * Shared Test Helpers
 *
 * Shared helper functions for Playwright E2E tests and Vitest unit tests.
 * Keep these utilities synchronized between scaffolds.
 *
 * @package {{theme_slug}}
 * @see https://playwright.dev/docs/intro for Playwright documentation
 * @see https://vitest.dev/api/ for Vitest documentation
 */

/**
 * Wait for a selector and return the locator (Playwright)
 * @param {import('@playwright/test').Page} page
 * @param {string}                          selector
 * @param {Object}                          [options]
 * @return {Promise<import('@playwright/test').Locator>}
 */
async function waitForSelector( page, selector, options = {} ) {
	await page.waitForSelector( selector, options );
	return page.locator( selector );
}

/**
 * Fill a field by label (Playwright)
 * @param {import('@playwright/test').Page} page
 * @param {string}                          label
 * @param {string}                          value
 */
async function fillByLabel( page, label, value ) {
	await page.getByLabel( label ).fill( value );
}

/**
 * Click a button by role and name (Playwright)
 * @param {import('@playwright/test').Page} page
 * @param {string}                          name
 */
async function clickButton( page, name ) {
	await page.getByRole( 'button', { name } ).click();
}

/**
 * Wait for WordPress admin page to load
 * @param {import('@playwright/test').Page} page
 * @return {Promise<void>}
 */
async function waitForWpAdmin( page ) {
	await page.waitForSelector( '#wpadminbar', { timeout: 10000 } );
}

/**
 * Navigate to Site Editor for theme testing
 * @param {import('@playwright/test').Page} page
 * @return {Promise<void>}
 */
async function navigateToSiteEditor( page ) {
	await page.goto( '/wp-admin/site-editor.php' );
	await page.waitForSelector( '.wp-editor-panel', { timeout: 10000 } );
}

/**
 * Navigate to block editor for testing
 * @param {import('@playwright/test').Page} page
 * @param {string}                          postType
 * @return {Promise<void>}
 */
async function navigateToBlockEditor( page, postType = 'post' ) {
	await page.goto( `/wp-admin/post-new.php?post_type=${ postType }` );
	await page.waitForSelector( '.block-editor', { timeout: 10000 } );
}

/**
 * Check accessibility of a page (Playwright with axe-core)
 * @param {import('@playwright/test').Page} page
 * @return {Promise<Object>}
 */
async function checkAccessibility( page ) {
	// Requires @axe-core/playwright to be installed
	const results = await page.evaluate( () => {
		// Placeholder for axe-core integration
		return { violations: [] };
	} );
	return results;
}

/**
 * Utility: Reset test state (Vitest)
 */
function resetTestState() {
	// For use with Vitest
	// vi.clearAllMocks() and vi.resetModules() available when needed
}

module.exports = {
	// Playwright E2E helpers
	waitForSelector,
	fillByLabel,
	clickButton,
	waitForWpAdmin,
	navigateToSiteEditor,
	navigateToBlockEditor,
	checkAccessibility,

	// Vitest helpers (for compatibility)
	resetTestState,
};
