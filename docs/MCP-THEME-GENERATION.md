# MCP Theme Generation Contract

The block-theme-scaffold MCP server enables LLMs to generate WordPress block themes through the Model Context Protocol. This document defines the contract between Claude and the scaffolding system.

## Overview

The MCP server exposes four tools that implement a safe, approval-based generation workflow:

1. **discover** — Read-only: list all configuration fields the generator accepts
2. **validate_config** — Read-only: validate a configuration without generating
3. **preview** — Staged generation: generate into a private staging folder, report changes
4. **generate** — Approval-based: write an approved preview to the destination

The workflow is **always**: discover → validate_config → preview → (user approves) → generate.

## Tool Contract

### discover

**Purpose:** Describe every configuration field the theme generator accepts.

**Input:** None

**Output:**
```typescript
{
  fields: {
    [fieldName: string]: {
      required: boolean
      type: string
      description: string
      pattern?: string
      examples: string[]
      default?: string
    }
  }
  limits: string[]  // Constraints and limits (file sizes, naming rules, etc.)
  destination: string  // Where generated themes are written
  contract: string  // This contract version
}
```

**Side effects:** None. Read-only.

**Example:**
```json
{
  "fields": {
    "theme_slug": {
      "required": true,
      "type": "string",
      "description": "Machine-readable theme identifier",
      "pattern": "^[a-z0-9-]+$",
      "examples": ["my-theme", "acme-block-theme"],
      "default": null
    },
    "theme_name": {
      "required": true,
      "type": "string",
      "description": "Human-readable theme name",
      "examples": ["My Theme", "Acme Block Theme"],
      "default": null
    }
  },
  "limits": [
    "theme_slug: 1-255 chars, lowercase letters/numbers/hyphens only",
    "theme_name: 1-255 chars, any characters allowed",
    "Files must not exceed 100 MiB each"
  ],
  "destination": "generated-themes/<theme_slug>",
  "contract": "1.0.0"
}
```

---

### validate_config

**Purpose:** Validate a theme configuration without generating anything.

**Input:**
```typescript
{
  config: Record<string, unknown>
}
```

**Output:**
```typescript
{
  valid: boolean
  errors: Array<{
    field: string
    code: string  // MISSING_REQUIRED, INVALID_TYPE, PATTERN_MISMATCH, etc.
    message: string
  }>
  warnings: string[]
  normalised: {
    [fieldName: string]: {
      value: unknown
      source: "supplied" | "derived" | "default"
    }
  }
  values: Record<string, unknown>  // The normalised config values
}
```

**Side effects:** None. Read-only.

**Example:**
```json
{
  "valid": true,
  "errors": [],
  "warnings": ["theme_description not supplied; using default"],
  "normalised": {
    "theme_slug": {
      "value": "my-theme",
      "source": "supplied"
    },
    "theme_name": {
      "value": "My Theme",
      "source": "supplied"
    },
    "license_uri": {
      "value": "https://www.gnu.org/licenses/gpl-3.0.html",
      "source": "derived"
    }
  },
  "values": {
    "theme_slug": "my-theme",
    "theme_name": "My Theme",
    "license_uri": "https://www.gnu.org/licenses/gpl-3.0.html"
  }
}
```

---

### preview

**Purpose:** Generate a theme into a private staging folder. Report exactly what `generate` would do.

**Input:**
```typescript
{
  config: Record<string, unknown>
  destination?: string  // Defaults to generated-themes/<theme_slug>
}
```

**Output:**
```typescript
{
  previewId: string  // Unique ID for this preview; pass to generate()
  approvalHash: string  // SHA-256 hash for approval verification
  destination: string  // Where files will be written if approved
  stagingFolder: string  // Private temp folder (cleaned up after generate)
  files: Array<{
    path: string
    type: "create" | "overwrite" | "unchanged" | "conflict"
    before?: {
      hash: string
      size: number
    }
    after: {
      hash: string
      size: number
    }
  }>
  stats: {
    created: number
    overwritten: number
    unchanged: number
    conflicts: number
    totalSize: number
  }
  conflicts?: Array<{
    path: string
    reason: "type_clash" | "untracked_symlink"  // Why merge would fail
    details: string
  }>
  journal: Array<{
    timestamp: string
    operation: string
  }>
  freshness: {
    generatedAt: string  // ISO 8601
    expiresAt: string  // 1 hour later
    isStale: false
  }
}
```

**Side effects:**
- Creates a temporary staging folder (auto-cleaned after generate or after 1 hour)
- Writes a log file in the scaffold for auditing
- **Never writes the destination**

**Safety guarantees:**
1. No files are written to the destination
2. All changes are staged in a private temp folder
3. File hashes enable verification that the preview hasn't changed
4. Conflicts are detected and reported before generate is called
5. Previews expire after 1 hour

**Example:**
```json
{
  "previewId": "preview_abc123def456",
  "approvalHash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "destination": "/path/to/generated-themes/my-theme",
  "stagingFolder": "/tmp/theme-preview-xyz789",
  "files": [
    {
      "path": "theme.json",
      "type": "create",
      "after": {
        "hash": "abc123...",
        "size": 1024
      }
    },
    {
      "path": "functions.php",
      "type": "overwrite",
      "before": {
        "hash": "old123...",
        "size": 512
      },
      "after": {
        "hash": "new456...",
        "size": 768
      }
    }
  ],
  "stats": {
    "created": 42,
    "overwritten": 3,
    "unchanged": 15,
    "conflicts": 0,
    "totalSize": 524288
  },
  "conflicts": [],
  "journal": [
    {
      "timestamp": "2026-12-26T21:54:43.000Z",
      "operation": "staging_folder_created"
    },
    {
      "timestamp": "2026-12-26T21:54:44.000Z",
      "operation": "theme_files_generated"
    }
  ],
  "freshness": {
    "generatedAt": "2026-12-26T21:54:43.000Z",
    "expiresAt": "2026-12-26T22:54:43.000Z",
    "isStale": false
  }
}
```

---

### generate

**Purpose:** Write an approved preview to its destination. Call only after the user has explicitly approved that exact preview.

**Input:**
```typescript
{
  previewId: string  // From preview()
  approvalHash: string  // From preview(), unchanged
  approved: boolean  // true only when user explicitly approved
}
```

**Output:**
```typescript
{
  generated: boolean
  destination: string
  filesCreated: number
  filesOverwritten: number
  backupsCreated: Array<string>  // Paths to backup files
  journal: Array<{
    timestamp: string
    operation: string
    details?: string
  }>
}
```

**Side effects:**
- Writes files to the destination
- Creates backups of overwritten files (timestamp-suffixed)
- Cleans up the staging folder
- Logs all operations
- **Never deletes anything**
- **Never modifies Git files** (.git/, .gitignore, etc.)
- **Never writes symlinks**

**Safety guarantees:**
1. Backups are created before any file is overwritten
2. All writes are atomic (temp file + rename)
3. If any file fails to write, the operation stops and reports what succeeded/failed
4. Git repository state is never modified
5. Stale previews (>1 hour old) are rejected
6. Approval hash mismatch is rejected (destination changed since preview)

**Error cases:**

| Code | Meaning | Cause |
|------|---------|-------|
| `PREVIEW_NOT_FOUND` | Preview ID doesn't exist or expired | Called without a valid preview result |
| `APPROVAL_MISMATCH` | Approval hash doesn't match | Destination changed since preview |
| `STALE_PREVIEW` | Preview is >1 hour old | Called after preview expires |
| `UNSAFE_DESTINATION` | Destination validation failed | Destination is invalid/unsafe |
| `CONFLICT` | File conflicts detected | Files that would create type clashes, symlinks |
| `PARTIAL_WRITE` | Some files failed | Recoverable failure; backups created, journal logged |
| `INTERNAL` | Unexpected error | Bug or system error; check logs |

**Example:**
```json
{
  "generated": true,
  "destination": "/path/to/generated-themes/my-theme",
  "filesCreated": 42,
  "filesOverwritten": 3,
  "backupsCreated": [
    "/path/to/generated-themes/my-theme/functions.php.backup.20261226T215443Z",
    "/path/to/generated-themes/my-theme/style.css.backup.20261226T215443Z"
  ],
  "journal": [
    {
      "timestamp": "2026-12-26T21:54:43.000Z",
      "operation": "approval_verified",
      "details": "Hash matches preview"
    },
    {
      "timestamp": "2026-12-26T21:54:43.000Z",
      "operation": "backup_created",
      "details": "functions.php"
    },
    {
      "timestamp": "2026-12-26T21:54:44.000Z",
      "operation": "files_written",
      "details": "45 files written"
    },
    {
      "timestamp": "2026-12-26T21:54:44.000Z",
      "operation": "staging_cleaned",
      "details": "Temporary folder removed"
    }
  ]
}
```

---

## Workflow

### Safe Generation Flow

```
1. discover
   ↓ (get list of fields)
2. validate_config
   ↓ (validate user's config; check for errors/warnings)
3. preview
   ↓ (generate into staging; show changes to user)
4. [USER REVIEWS AND APPROVES IN CLAUDE]
   ↓
5. generate
   ↓ (write approved preview to destination)
   Success!
```

### Error Handling

**At validate_config:**
- Stop if configuration has errors
- Warn about missing/unknown fields

**At preview:**
- Stop if conflicts detected
- Warn about unusual changes
- Always create a unique previewId
- Always create an approvalHash for verification

**At generate:**
- Reject if preview expired (>1 hour)
- Reject if destination changed since preview (hash mismatch)
- Reject if approval is false
- Create backups before any overwrite
- If any file fails, report partial success + journal
- Never delete files

---

## Merge Rules

The generator follows seven immutable rules when merging files:

1. **Never delete.** Files are created or overwritten, never deleted.
2. **Overwrite matching.** Files that match the generated output are overwritten (safe).
3. **Leave others.** Existing files not in the generated theme are left untouched.
4. **Protect Git.** The `.git/` directory and `.gitignore` are never modified.
5. **No symlinks.** Symbolic links are never written to the destination.
6. **Type clashes block.** If a file exists as a directory and the generated version is a file (or vice versa), the merge stops with a CONFLICT error.
7. **Write safely.** All writes are atomic: temp file + rename. If anything fails, backups are made and the journal is logged.

---

## Configuration Schema

The generator accepts theme configuration as a flat object. All fields are optional except those marked `required: true` in `discover()`.

**Core fields:**
- `theme_slug` (required) — Machine-readable identifier (a-z0-9-)
- `theme_name` (required) — Human-readable name
- `author` (required) — Theme author name
- `theme_uri` (required) — Theme homepage URL

**Derived fields (computed if not supplied):**
- `license_uri` — Defaults to GPL-3.0 if not supplied
- `theme_repo_url` — Computed from theme_uri if not supplied

**See `discover()` for the complete schema.**

---

## Approval Binding

Approval is verified using SHA-256 hashing:

1. At `preview`, an `approvalHash` is computed from the complete preview state
2. At `generate`, the same hash is recomputed
3. If the hashes don't match, the destination changed and the merge is rejected
4. This prevents accidental overwrites if the user changes the destination between preview and generate

---

## Error Codes

The server returns structured errors with codes from the CODES object:

```typescript
{
  code: "INVALID_CONFIG" | "UNSAFE_DESTINATION" | "CONFLICT" | 
        "PREVIEW_NOT_FOUND" | "APPROVAL_MISMATCH" | "STALE_PREVIEW" | 
        "STAGING_FAILED" | "PARTIAL_WRITE" | "INTERNAL"
  message: string
  details: Record<string, unknown>
}
```

**Usage in Claude:** Always check the error code, not just the message. The code determines whether the error is recoverable (try again) or requires user intervention (fix config, resolve conflicts, etc.).

---

## Implementation Notes

- **Node 24.18+:** The MCP server runs on Node 24.18 or later, using type stripping for TypeScript
- **stdio transport:** Communication happens over stdio, not HTTP
- **Approval model:** No automatic approval; `approved: boolean` must be explicitly true
- **Preview expiry:** Previews expire after 1 hour; call preview again if needed
- **Stale destination check:** The approval hash detects if the destination changed since preview

---

## Example: Generate a Theme

### Step 1: Discover fields
```
→ discover()
← (see fields, limits, examples)
```

### Step 2: Validate configuration
```
→ validate_config({
    "config": {
      "theme_slug": "acme-block",
      "theme_name": "Acme Block Theme",
      "author": "Acme Corp",
      "theme_uri": "https://acme.com/theme"
    }
  })
← {
    "valid": true,
    "errors": [],
    "warnings": [],
    "normalised": { ... },
    "values": { ... }
  }
```

### Step 3: Preview generation
```
→ preview({
    "config": {
      "theme_slug": "acme-block",
      "theme_name": "Acme Block Theme",
      "author": "Acme Corp",
      "theme_uri": "https://acme.com/theme"
    },
    "destination": "/path/to/generated-themes/acme-block"
  })
← {
    "previewId": "preview_xyz789",
    "approvalHash": "e3b0c44298fc1c14...",
    "destination": "/path/to/generated-themes/acme-block",
    "files": [ ... ],
    "stats": {
      "created": 42,
      "overwritten": 0,
      "unchanged": 15,
      "conflicts": 0
    },
    "conflicts": [],
    "freshness": {
      "generatedAt": "2026-12-26T21:54:43Z",
      "expiresAt": "2026-12-26T22:54:43Z",
      "isStale": false
    }
  }
```

### Step 4: User reviews and approves

[Claude shows the user the preview, describes changes, and waits for explicit approval]

### Step 5: Generate
```
→ generate({
    "previewId": "preview_xyz789",
    "approvalHash": "e3b0c44298fc1c14...",
    "approved": true
  })
← {
    "generated": true,
    "destination": "/path/to/generated-themes/acme-block",
    "filesCreated": 42,
    "filesOverwritten": 0,
    "backupsCreated": [],
    "journal": [ ... ]
  }
```

Theme is now ready at `/path/to/generated-themes/acme-block`!

---

## Testing

The MCP server includes a comprehensive test suite:

```bash
npm run test:mcp              # Run all tests
npm run test:mcp:watch       # Watch mode
npm run test:mcp:coverage    # Coverage report
```

**Coverage target:** 80% across all modules.

**Test files:**
- `errors.test.mts` — Error handling and codes
- `config.test.mts` — Configuration validation
- `preview.test.mts` — Staging, hashing, freshness
- `merge.test.mts` — Merge safety and atomic writes
- `server.test.mts` — Tool registration and contracts

---

## See Also

- [MCP Protocol](https://modelcontextprotocol.io/) — Model Context Protocol specification
- [scripts/mcp/server.mts](../scripts/mcp/server.mts) — Server implementation
- [scripts/mcp/__tests__/](../scripts/mcp/__tests__/) — Test suite
