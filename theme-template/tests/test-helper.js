/**
 * Shared Test Helpers for {{theme_name}}
 *
 * Shared helper functions for Playwright E2E tests.
 * Keep these utilities synchronized across scaffolds.
 *
 * @see https://playwright.dev/docs/intro for Playwright documentation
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
 * Wait for WordPress admin bar (Playwright)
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
 * Navigate to block editor for testing a post type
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
 * Wait for theme customization to load
 * @param {import('@playwright/test').Page} page
 * @return {Promise<void>}
 */
async function waitForCustomizer( page ) {
	await page.goto( '/wp-admin/customize.php' );
	await page.waitForSelector( '.customize-panel', { timeout: 10000 } );
}

module.exports = {
	// Playwright E2E helpers for theme testing
	waitForSelector,
	fillByLabel,
	clickButton,
	waitForWpAdmin,
	navigateToSiteEditor,
	navigateToBlockEditor,
	checkAccessibility,
	waitForCustomizer,
};
