import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { isCommandAvailable, isStudioRegistered, detectEnvironment, buildCommand, main } from '../../scripts/wp-runner.js';

// ============================================================================
// MOCK SETUP
// ============================================================================

vi.mock('child_process', () => ({
	execSync: vi.fn(),
	spawnSync: vi.fn(),
}));

vi.mock('fs', () => ({
	default: {},
}));

// Import after mocking
const { execSync, spawnSync } = require('child_process');

// ============================================================================
// FIXTURE DATA - Studio CLI Responses
// ============================================================================

const STUDIO_RESPONSES = {
	empty: JSON.stringify([]),
	singleSite: JSON.stringify([
		{
			path: '/Users/test/WordPress',
			name: 'test-site',
		},
	]),
	nestedPath: JSON.stringify([
		{
			path: '/Users/test',
			name: 'parent-site',
		},
	]),
	malformed: '{invalid json}',
};

// ============================================================================
// TEST: isCommandAvailable()
// ============================================================================

describe('isCommandAvailable()', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		Object.defineProperty(process, 'platform', {
			value: 'darwin',
			configurable: true,
		});
	});

	it('returns true when command exists on Unix systems', () => {
		execSync.mockReturnValue(Buffer.from(''));
		expect(isCommandAvailable('studio')).toBe(true);
	});

	it('returns false when command does not exist', () => {
		execSync.mockImplementation(() => {
			throw new Error('command not found');
		});
		expect(isCommandAvailable('studio')).toBe(false);
	});

	it('uses "where" command on Windows', () => {
		Object.defineProperty(process, 'platform', {
			value: 'win32',
			configurable: true,
		});
		execSync.mockReturnValue(Buffer.from(''));
		expect(isCommandAvailable('wp')).toBe(true);
		expect(execSync).toHaveBeenCalledWith('where wp', { stdio: 'ignore' });
	});

	// TODO: Test edge cases and error scenarios
});

// ============================================================================
// TEST: isStudioRegistered()
// ============================================================================

describe('isStudioRegistered()', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns true when cwd matches registered site path', () => {
		execSync.mockReturnValue(STUDIO_RESPONSES.singleSite);
		expect(isStudioRegistered('/Users/test/WordPress')).toBe(true);
	});

	it('returns true when cwd is nested in registered site', () => {
		execSync.mockReturnValue(STUDIO_RESPONSES.nestedPath);
		expect(isStudioRegistered('/Users/test/WordPress/wp-content/plugins')).toBe(true);
	});

	it('returns false when cwd not in registered site', () => {
		execSync.mockReturnValue(STUDIO_RESPONSES.singleSite);
		expect(isStudioRegistered('/Users/other/path')).toBe(false);
	});

	it('returns false when studio returns empty list', () => {
		execSync.mockReturnValue(STUDIO_RESPONSES.empty);
		expect(isStudioRegistered('/Users/test')).toBe(false);
	});

	it('returns false when JSON is malformed', () => {
		execSync.mockReturnValue(STUDIO_RESPONSES.malformed);
		expect(isStudioRegistered('/Users/test')).toBe(false);
	});

	it('returns false when execSync throws', () => {
		execSync.mockImplementation(() => {
			throw new Error('studio failed');
		});
		expect(isStudioRegistered('/Users/test')).toBe(false);
	});

	// TODO: Test path with trailing slashes, Windows paths, symlinks
});

// ============================================================================
// TEST: detectEnvironment()
// ============================================================================

describe('detectEnvironment()', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		process.argv = ['node', 'wp-runner.js'];
		delete process.env.WP_CLI_ENV;
	});

	afterEach(() => {
		delete process.env.WP_CLI_ENV;
	});

	describe('--env flag priority', () => {
		it('returns studio when --env=studio', () => {
			process.argv = ['node', 'wp-runner.js', '--env=studio', 'plugin', 'list'];
			const result = detectEnvironment();
			expect(result.cli).toBe('studio');
			expect(result.label).toContain('explicit');
		});

		it('returns wp when --env=wp', () => {
			process.argv = ['node', 'wp-runner.js', '--env=wp', 'db', 'export'];
			const result = detectEnvironment();
			expect(result.cli).toBe('wp');
		});

		it('returns null when --env=none', () => {
			process.argv = ['node', 'wp-runner.js', '--env=none'];
			const result = detectEnvironment();
			expect(result.cli).toBeNull();
		});

		it('overrides WP_CLI_ENV environment variable', () => {
			process.argv = ['node', 'wp-runner.js', '--env=wp'];
			process.env.WP_CLI_ENV = 'studio';
			const result = detectEnvironment();
			expect(result.cli).toBe('wp');
		});
	});

	describe('WP_CLI_ENV environment variable', () => {
		it('returns studio when WP_CLI_ENV=studio', () => {
			process.env.WP_CLI_ENV = 'studio';
			const result = detectEnvironment();
			expect(result.cli).toBe('studio');
		});

		it('returns wp when WP_CLI_ENV=wp', () => {
			process.env.WP_CLI_ENV = 'wp';
			const result = detectEnvironment();
			expect(result.cli).toBe('wp');
		});

		it('returns null when WP_CLI_ENV=none', () => {
			process.env.WP_CLI_ENV = 'none';
			const result = detectEnvironment();
			expect(result.cli).toBeNull();
		});
	});

	// TODO: Test auto-detection scenarios, error handling
});

// ============================================================================
// TEST: buildCommand()
// ============================================================================

describe('buildCommand()', () => {
	it('prepends "studio wp" for studio', () => {
		const result = buildCommand('studio', ['plugin', 'list']);
		expect(result).toEqual(['studio', 'wp', 'plugin', 'list']);
	});

	it('prepends "wp" for standard CLI', () => {
		const result = buildCommand('wp', ['plugin', 'activate', 'my-plugin']);
		expect(result).toEqual(['wp', 'plugin', 'activate', 'my-plugin']);
	});

	it('removes --env flag from args', () => {
		const result = buildCommand('studio', ['--env=studio', 'plugin', 'list']);
		expect(result).toEqual(['studio', 'wp', 'plugin', 'list']);
	});

	it('preserves other flags', () => {
		const result = buildCommand('wp', ['--env=wp', '--porcelain', 'plugin', 'list']);
		expect(result).toEqual(['wp', '--porcelain', 'plugin', 'list']);
	});

	it('handles empty args', () => {
		const result = buildCommand('studio', []);
		expect(result).toEqual(['studio', 'wp']);
	});

	// TODO: Test complex arguments with spaces, quotes, etc
});

// ============================================================================
// TEST: main()
// ============================================================================

describe('main()', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		process.argv = ['node', 'wp-runner.js'];
	});

	it('displays help with no arguments', () => {
		process.argv = ['node', 'wp-runner.js'];
		const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
		expect(() => main()).toThrow();
		expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Unified WP-CLI Runner'));
		consoleSpy.mockRestore();
	});

	it('displays help with --help', () => {
		process.argv = ['node', 'wp-runner.js', '--help'];
		const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
		expect(() => main()).toThrow();
		expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('USAGE'));
		consoleSpy.mockRestore();
	});

	it('reports detection with --env=none', () => {
		process.argv = ['node', 'wp-runner.js', '--env=none'];
		const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
		expect(() => main()).toThrow();
		expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Detected'));
		consoleSpy.mockRestore();
	});

	// TODO: Test error handling, execution scenarios
});

// ============================================================================
// INTEGRATION TESTS
// ============================================================================

describe('Integration', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		process.argv = ['node', 'wp-runner.js'];
		delete process.env.WP_CLI_ENV;
	});

	// TODO: Test full detection → routing → execution flow
	// TODO: Test priority chain and fallbacks
	// TODO: Test real-world commands
});
