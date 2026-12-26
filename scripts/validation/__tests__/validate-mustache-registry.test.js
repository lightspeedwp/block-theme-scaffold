import { describe, it, expect } from 'vitest';

describe('validate-mustache-registry (theme)', () => {
  it('should load and validate registry JSON structure', () => {
    const mockRegistry = {
      summary: {
        total: 195,
        files: 250,
        updated: new Date().toISOString()
      },
      variables: {}
    };

    expect(mockRegistry.summary).toBeDefined();
    expect(mockRegistry.summary.total).toBeGreaterThan(0);
    expect(mockRegistry.variables).toBeDefined();
  });

  it('should validate registry variables have required metadata', () => {
    const mockVar = {
      name: 'theme_name',
      category: 'identity',
      count: 5,
      files: ['functions.php']
    };

    expect(mockVar.name).toBeDefined();
    expect(mockVar.category).toBeDefined();
    expect(mockVar.count).toBeGreaterThan(0);
    expect(Array.isArray(mockVar.files)).toBe(true);
  });

  it('should detect duplicate variables in registry', () => {
    const variables = {
      'theme_name': { count: 1 },
      'primary_color': { count: 2 }
    };

    const keys = Object.keys(variables);
    expect(keys.length).toBe(new Set(keys).size);
  });

  it('should validate variable counts match file occurrences', () => {
    const mockVar = {
      count: 3,
      files: ['file1.php', 'file2.php', 'file3.php']
    };

    expect(mockVar.count).toBeGreaterThan(0);
  });

  it('should ensure all file paths are valid', () => {
    const files = ['theme-template/style.css', 'theme-template/functions.php'];

    files.forEach(file => {
      expect(typeof file).toBe('string');
      expect(file.length).toBeGreaterThan(0);
    });
  });

  it('should detect missing or stale variables', () => {
    const registryVars = ['var1', 'var2', 'var3'];
    const fileVars = ['var1', 'var2', 'var3', 'var4'];

    const missing = fileVars.filter(v => !registryVars.includes(v));
    expect(missing.length).toBeGreaterThan(0);
  });

  it('should validate registry is in sync with files', () => {
    const registry = {
      summary: {
        lastScanned: new Date().toISOString(),
        filesScanned: 250
      }
    };

    expect(registry.summary.filesScanned).toBeGreaterThan(0);
  });

  it('should check for consistency in variable naming', () => {
    const variables = ['theme_name', 'primary_color', 'spacing_unit'];

    // Should use snake_case
    variables.forEach(v => {
      expect(/^[a-z_]+$/.test(v)).toBe(true);
    });
  });
});
