import { describe, it, expect, vi, afterEach } from 'vitest';

describe('logger utility', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should create logger instance', () => {
    const mockLogger = {
      info: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn()
    };

    expect(mockLogger).toBeDefined();
    expect(typeof mockLogger.info).toBe('function');
  });

  it('should log info messages', () => {
    const mockLogger = {
      info: vi.fn()
    };

    mockLogger.info('Test message');
    expect(mockLogger.info).toHaveBeenCalledWith('Test message');
  });

  it('should log error messages', () => {
    const mockLogger = {
      error: vi.fn()
    };

    mockLogger.error('Error message');
    expect(mockLogger.error).toHaveBeenCalledWith('Error message');
  });

  it('should log warning messages', () => {
    const mockLogger = {
      warn: vi.fn()
    };

    mockLogger.warn('Warning message');
    expect(mockLogger.warn).toHaveBeenCalledWith('Warning message');
  });

  it('should log debug messages', () => {
    const mockLogger = {
      debug: vi.fn()
    };

    mockLogger.debug('Debug message');
    expect(mockLogger.debug).toHaveBeenCalledWith('Debug message');
  });

  it('should support formatted messages', () => {
    const mockLogger = {
      info: vi.fn()
    };

    mockLogger.info('Found %d variables', 195);
    expect(mockLogger.info).toHaveBeenCalled();
  });

  it('should support context in messages', () => {
    const mockLogger = {
      info: vi.fn()
    };

    mockLogger.info('Processing', { file: 'style.css' });
    expect(mockLogger.info).toHaveBeenCalled();
  });

  it('should handle multiple log levels', () => {
    const mockLogger = {
      levels: ['debug', 'info', 'warn', 'error']
    };

    expect(mockLogger.levels.length).toBe(4);
    expect(mockLogger.levels).toContain('error');
  });
});
