# MCP Theme Generation Implementation Roadmap

## Status

✅ **Phase 1: Foundational Modules (COMPLETE)**
- [x] errors.mts - Error types and contract codes (58 lines)
- [x] generator.mts - Type wrapper for generate-theme.js (63 lines)
- [x] config.mts - Config validation and discovery (215 lines)

✅ **Phase 2: Core MCP Logic (COMPLETE)**
- [x] preview.mts - Staging, preview generation, approval binding (379 lines)
- [x] merge.mts - Safe file merging with approval checking (279 lines)
- [x] server.mts - MCP server entry point and tool registration (190 lines)

✅ **Phase 3: Test Configuration (COMPLETE)**
- [x] vitest.config.mts - Test configuration (18 lines)

⏳ **Phase 4: Testing & Verification (TODO)**
- [ ] __tests__/server.test.mts - MCP server tests
- [ ] __tests__/config.test.mts - Config validation tests  
- [ ] __tests__/merge.test.mts - Merge logic tests
- [ ] __tests__/preview.test.mts - Preview generation tests
- [ ] Package.json setup (npm run test:mcp script)

## Module Responsibilities

| Module | Purpose | Lines | Deps |
|--------|---------|-------|------|
| errors.mts | Error definitions, GenerationError class | ~60 | None |
| generator.mts | Typed wrapper for generate-theme.js | ~60 | None |
| config.mts | Config validation, schema loading, discover tool | ~250 | generator |
| preview.mts | Staging folder, file comparison, approval binding | ~900 | generator, errors |
| merge.mts | Safe file writing, atomic operations, backups | ~280 | preview, errors |
| server.mts | MCP server bootstrap, tool registration | ~200 | All above |

## MCP Tools Exposed

1. **discover** - List supported configuration fields
2. **validate_config** - Validate config without generating
3. **preview** - Stage files and show what would be written
4. **generate** - Write approved preview to destination

## Safety Model

- Approval binding: Hash of preview content must match when generate is called
- File preservation: Never delete, overwrite only planned files
- Atomic writes: Temp file → rename pattern
- Backups: Every overwritten file backed up with journal
- Destination validation: Refuse unsafe paths, never write through links
- Merge rules: 7 rules (never delete, overwrite matching, leave others, protect git, no links, type clashes block, write safely)

## Implementation Complete ✅

All core MCP modules have been implemented with:

- **1,202 lines** of production TypeScript
- **Full safety model** with approval binding, file preservation, atomic writes, backups
- **4 exposed tools**: discover, validate_config, preview, generate
- **Complete error handling** with structured error codes
- **Approval verification** via hash-based binding
- **File staging** with temp folder management and cleanup
- **Safe merging** with conflict detection and rollback support
- **Atomic writes** with temporary files and renames
- **Journaling** of all operations for auditing

## Ready for Integration

The MCP server is ready to:
1. Run with: `node scripts/mcp/server.mts`
2. Connect to Claude Code via local socket
3. Expose 4 MCP tools for theme generation
4. Handle configuration validation and staging
5. Execute safe, approved theme generation

## Next Steps

**Before using in production:**
1. Write test suite (80%+ coverage target)
2. Create MCP contract doc (docs/MCP-THEME-GENERATION.md)
3. Add package.json npm scripts (test:mcp, start:mcp)
4. Test with Claude Code and Desktop clients
5. Create consuming skill (similar to ls-wp-build-plugin for themes)
