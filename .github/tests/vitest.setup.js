/**
 * Vitest setup file for block theme scaffold.
 *
 * @package
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { vi, afterEach } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Ensure local storage directory
const localStorageDir = path.join(
	__dirname,
	'..',
	'..',
	'.test-temp',
	'localstorage'
);
fs.mkdirSync(localStorageDir, { recursive: true });
process.env.LOCAL_STORAGE_DIRECTORY = localStorageDir;
const localStorageFile = path.join(localStorageDir, 'localstorage.json');
fs.writeFileSync(localStorageFile, '', { flag: 'a' });
process.env.LOCAL_STORAGE_FILE = localStorageFile;

// Mock WordPress dependencies
vi.mock('@wordpress/i18n', () => ({
	__: vi.fn((text) => text),
	_x: vi.fn((text) => text),
	_n: vi.fn((single, plural, number) =>
		number === 1 ? single : plural
	),
	sprintf: vi.fn((format, ...args) => {
		return format.replace(/%[sdifF%]/g, () => args.shift());
	}),
}));

// Mock console methods to reduce noise in tests
global.console = {
	...console,
	warn: vi.fn(),
	error: vi.fn(),
	log: vi.fn(),
};

// Set up global test environment
global.wp = {
	i18n: {
		__: vi.fn((text) => text),
		_x: vi.fn((text) => text),
		_n: vi.fn((single, plural, number) =>
			number === 1 ? single : plural
		),
		sprintf: vi.fn(),
	},
};

// Mock fetch for API calls
global.fetch = vi.fn(() =>
	Promise.resolve({
		ok: true,
		json: () => Promise.resolve({}),
	})
);

// Reset mocks after each test
afterEach(() => {
	vi.clearAllMocks();
});
