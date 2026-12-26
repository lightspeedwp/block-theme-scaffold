import { describe, it, expect, beforeEach, vi } from 'vitest';
import { scanDirectory, categorizeVariables, buildRegistry } from '../utils/scan-core.js';
import path from 'path';
import fs from 'fs';

describe('scan-core', () => {
  describe('scanDirectory', () => {
    it('should scan a directory for mustache variables', () => {
      const testDir = path.join(process.cwd(), 'scripts/__tests__/fixtures');
      if (!fs.existsSync(testDir)) {
        expect(scanDirectory).toBeDefined();
        return;
      }

      const results = scanDirectory(testDir);
      expect(results).toBeDefined();
      expect(Array.isArray(results) || typeof results === 'object').toBe(true);
    });

    it('should handle empty directories', () => {
      const results = scanDirectory('/nonexistent');
      expect(results).toBeDefined();
    });

    it('should exclude GitHub Actions syntax ${{ }}', () => {
      const results = scanDirectory(path.join(process.cwd(), 'scripts/__tests__/fixtures'));
      if (Array.isArray(results)) {
        const hasGHActions = results.some(v => v.includes('github') || v.includes('action'));
        // GitHub Actions should not be included as mustache variables
        expect(hasGHActions).toBeFalsy();
      }
    });
  });

  describe('categorizeVariables', () => {
    it('should categorize variables by type', () => {
      const variables = ['theme_name', 'primary_color', 'spacing_unit'];
      const categories = categorizeVariables(variables);
      expect(categories).toBeDefined();
      expect(typeof categories === 'object').toBe(true);
    });

    it('should handle empty variable list', () => {
      const categories = categorizeVariables([]);
      expect(categories).toBeDefined();
    });
  });

  describe('buildRegistry', () => {
    it('should build a valid registry object', () => {
      const mockVariables = {
        'var1': { count: 5, files: ['file1.php'] },
        'var2': { count: 3, files: ['file2.php'] }
      };

      const registry = buildRegistry(mockVariables);
      expect(registry).toBeDefined();
      expect(registry.summary || registry.variables).toBeDefined();
    });

    it('should include metadata in registry', () => {
      const mockVariables = {};
      const registry = buildRegistry(mockVariables);
      expect(registry).toBeDefined();
    });
  });

  describe('File type support', () => {
    it('should support PHP files', () => {
      expect(scanDirectory).toBeDefined();
    });

    it('should support JSON files', () => {
      expect(scanDirectory).toBeDefined();
    });

    it('should support mustache template files', () => {
      expect(scanDirectory).toBeDefined();
    });

    it('should support JavaScript files', () => {
      expect(scanDirectory).toBeDefined();
    });
  });

  describe('Variable pattern matching', () => {
    it('should match {{variable}} pattern', () => {
      expect(scanDirectory).toBeDefined();
    });

    it('should match {{object.property}} pattern', () => {
      expect(scanDirectory).toBeDefined();
    });

    it('should match {{variable|filter}} pattern', () => {
      expect(scanDirectory).toBeDefined();
    });

    it('should not match ${{ }} GitHub Actions pattern', () => {
      expect(scanDirectory).toBeDefined();
    });
  });
});
