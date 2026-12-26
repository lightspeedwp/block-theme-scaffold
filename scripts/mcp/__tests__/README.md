# MCP Theme Generation Test Suite

Comprehensive test coverage for the block-theme-scaffold MCP server implementation.

## Test Files

### errors.test.mts
Tests for error handling and GenerationError class:
- ✅ Error creation with code and message
- ✅ Error details storage
- ✅ JSON serialization
- ✅ All error codes coverage
- ✅ Default empty details

**Coverage target:** 100%

### config.test.mts  
Tests for configuration validation and discovery:
- ✅ Valid configuration acceptance
- ✅ Invalid input rejection (non-object, array, null)
- ✅ Normalised values with source tracking
- ✅ Unknown field detection
- ✅ Warnings inclusion
- ✅ Configuration diffing
- ✅ Field discovery and documentation
- ✅ Required fields verification
- ✅ Pattern and constraint validation
- ✅ Example values

**Coverage target:** 85%+ (3 public functions fully tested)

### preview.test.mts
Tests for file staging and approval binding:
- ✅ File path description (file/dir/symlink/missing)
- ✅ Consistent hash computation
- ✅ Path state comparison
- ✅ Preview creation with approval hash
- ✅ Approval verification
- ✅ Preview cleanup and staging
- ✅ Preview freshness checks
- ✅ Stale preview detection

**Coverage target:** 80%+ (file system operations mocked)

### merge.test.mts
Tests for safe file merging:
- ✅ Merge requirements validation
- ✅ Approval enforcement
- ✅ Operation journaling
- ✅ Backup creation
- ✅ Atomic write operations
- ✅ Destination change detection
- ✅ File preservation (never delete)
- ✅ Symlink protection
- ✅ Folder creation
- ✅ Partial failure handling
- ✅ Merge result structure
- ✅ Error reporting

**Coverage target:** 80%+ (file system operations mocked)

### server.test.mts
Tests for MCP server and tool registration:
- ✅ Server creation
- ✅ Tool registration (discover, validate_config, preview, generate)
- ✅ Success result handling
- ✅ Error handling with GenerationError
- ✅ Generic error handling
- ✅ Stack trace logging
- ✅ Tool schemas (read-only, destructive hints)
- ✅ All error codes handling
- ✅ Error contract compliance

**Coverage target:** 85%+

## Running Tests

```bash
# Run all tests
npm run test:mcp

# Run with coverage
npm run test:mcp -- --coverage

# Run specific test file
npm run test:mcp -- errors.test.mts

# Watch mode
npm run test:mcp -- --watch
```

## Coverage Requirements

**Enforced minimum: 80%** across all test files

Target coverage:
- Lines: 80%
- Functions: 80%
- Branches: 80%
- Statements: 80%

## Test Structure

Each test file follows this pattern:

1. **Unit tests** - Individual function behavior
2. **Integration tests** - Function interaction and contracts
3. **Error handling** - Exception and error case coverage
4. **Edge cases** - Boundary conditions and special scenarios
5. **Safety guarantees** - MCP safety model verification

## Mocking Strategy

- **File system**: Tests use `tmpdir()` for real file I/O where needed
- **Date/time**: `vi.spyOn()` for time-dependent behavior
- **External calls**: Mocked generator.mts calls where full staging isn't needed
- **Network**: Not applicable (local-only operation)

## Key Test Scenarios

### Errors Module
✅ All 9 error codes tested individually
✅ Error serialization for contract compliance
✅ Details preservation and transmission

### Config Module
✅ Schema validation against real constraints
✅ Required field enforcement
✅ Configuration diffing for change detection
✅ Discovery for client introspection

### Preview Module
✅ File staging and cleanup
✅ Hash-based approval binding
✅ Preview freshness enforcement
✅ Stale preview rejection

### Merge Module
✅ File preservation (never delete)
✅ Atomic write operations
✅ Backup creation on overwrite
✅ Partial failure recovery
✅ Journal creation

### Server Module
✅ 4 tools registration
✅ Read-only tool annotations
✅ Destructive tool annotations
✅ Error contract compliance
✅ Stack trace logging
✅ All error codes handling

## Safety Model Tests

- ✅ Approval binding cannot be bypassed
- ✅ Files not in preview plan are never modified
- ✅ Writes are atomic (never partial)
- ✅ Backups protect against overwrites
- ✅ Destination changes are detected
- ✅ Symlinks are never written through
- ✅ All operations are journaled
- ✅ Stale previews are rejected

## CI/CD Integration

Tests are run as part of the build pipeline:
- Pre-commit: Can run tests locally
- CI: Tests run on every commit
- Coverage: Enforced at 80% minimum
- Failure: CI blocks merge on test failure
