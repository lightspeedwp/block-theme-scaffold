# Schema to Variables Mapping Implementation Guide

This guide explains how to complete the `buildFieldMapping()` function in `scripts/utils/schema-to-variables-mapping.js`. This is a critical piece that documents **which theme config fields generate which mustache variables**.

## Why This Matters

The mapping serves multiple purposes:

1. **Developer Documentation** — Shows what each config field does in templates
2. **Validation** — Ensures all variables are accounted for (no undocumented placeholders)
3. **IDE Autocomplete** — Tools can hint which variables are available
4. **Change Impact Analysis** — When you modify a config field, know what templates are affected

## Current State

The mapping infrastructure is in place:
- `FIELD_TO_VARIABLES` constant contains starter mappings (mostly direct pass-through)
- Reverse mapping (`variableToFields`) is built automatically
- Tests exist to validate the mapping

**What's missing:** The core mapping for all schema fields, especially nested/flattened fields like `design_system.colors.*` and `design_system.typography.*`.

## Task: Implement `buildFieldMapping()`

### Location
File: `scripts/utils/schema-to-variables-mapping.js`, function `buildFieldMapping()` (starting at line ~71)

### What to Implement

The function should:

1. **Load theme-config.schema.json** from `.github/schemas/theme-config.schema.json`
2. **Extract all schema field paths** (both root and nested, e.g., `design_system.colors.primary_color`)
3. **Flatten nested paths** using a naming convention:
   - `design_system.colors.primary_color` → `primary_color`
   - `design_system.colors.secondary_color` → `secondary_color`
   - `design_system.typography.base_font` → `base_font`
4. **Build the field → variables mapping** by:
   - Reading the registry to see which variables are actually used
   - Cross-referencing discovered variables with config fields
   - Documenting the relationship
5. **Report unmapped variables** (variables in templates but not in config)
6. **Report unused config fields** (config fields that don't generate any variables)

### Input: Theme Config Schema

The schema has this structure:

```json
{
  "$schema": "...",
  "type": "object",
  "required": ["slug", "name", "author", "theme_uri"],
  "allOf": [
    { "$ref": "base-config.schema.json" },
    {
      "properties": {
        "slug": { "pattern": "^[a-z0-9-]{2,}$" },
        "name": { "minLength": 2 },
        "design_system": {
          "type": "object",
          "properties": {
            "colors": {
              "type": "object",
              "properties": {
                "primary_color": { "type": "string", "format": "color" },
                "secondary_color": { ... },
                ...
              }
            },
            "typography": {
              "type": "object",
              "properties": {
                "base_font": { ... },
                "heading_font": { ... },
                ...
              }
            },
            ...
          }
        },
        ...
      }
    }
  ]
}
```

### Output: Mapping Object

The function should return this structure:

```javascript
{
  fieldToVariables: {
    // Direct fields (root level)
    "slug": ["theme_slug"],
    "name": ["theme_name"],
    "author": ["author"],
    
    // Flattened nested fields
    "design_system.colors.primary_color": ["primary_color"],
    "design_system.colors.secondary_color": ["secondary_color"],
    "design_system.typography.base_font": ["base_font"],
    
    // ... more mappings
  },
  
  variableToFields: {
    // Reverse mapping (built automatically from fieldToVariables)
    "theme_slug": ["slug"],
    "theme_name": ["name"],
    "author": ["author"],
    "primary_color": ["design_system.colors.primary_color"],
    
    // ... more reverse mappings
  },
  
  derived: {
    // Variables that are computed, not provided by config
    "year": "computed from current date",
    "namespace": "computed from slug",
    "support_url": "computed from theme_uri",
    // ... (already defined in FIELD_TO_VARIABLES._derived)
  },
  
  summary: {
    totalFields: 45,           // number of config fields
    totalVariables: 52,        // number of unique variables
    derivedCount: 9,           // number of derived variables
  }
}
```

## Implementation Steps

### Step 1: Load the Schema

```javascript
const schemaPath = path.join(rootDir, '.github/schemas/theme-config.schema.json');
const baseSchemaPath = path.join(rootDir, '.github/schemas/base-config.schema.json');

let schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
let baseSchema = JSON.parse(fs.readFileSync(baseSchemaPath, 'utf8'));
```

### Step 2: Extract Field Paths

Walk the schema recursively to get all property paths:

```javascript
function extractFieldPaths(obj, prefix = '') {
  const paths = [];
  
  if (!obj.properties) return paths;
  
  for (const [key, value] of Object.entries(obj.properties)) {
    const fieldPath = prefix ? `${prefix}.${key}` : key;
    paths.push(fieldPath);
    
    // Recurse into nested objects
    if (value.type === 'object' && value.properties) {
      paths.push(...extractFieldPaths(value, fieldPath));
    }
  }
  
  return paths;
}

const allFields = extractFieldPaths(schema);
```

### Step 3: Flatten Nested Field Names

Map nested schema paths to variable names by extracting the leaf name:

```javascript
function getVariableNameForField(fieldPath) {
  // "design_system.colors.primary_color" → "primary_color"
  // "author" → "author"
  return fieldPath.split('.').pop();
}
```

### Step 4: Cross-Reference with Registry

Load the registry and check which variables are actually used:

```javascript
const registryPath = path.join(rootDir, 'scripts', 'mustache-variables-registry.json');
const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
const registryVariables = new Set(Object.keys(registry.variables || {}));
```

### Step 5: Build the Mapping

For each schema field, determine if it generates a variable:

```javascript
const fieldToVariables = {};

for (const field of allFields) {
  const varName = getVariableNameForField(field);
  
  // Check if this variable is used in templates
  if (registryVariables.has(varName)) {
    fieldToVariables[field] = [varName];
  }
}
```

### Step 6: Handle Special Cases

Some fields may need transformation:

```javascript
// If a field generates multiple variables (less common):
if (shouldGenerateMultipleVariables(field)) {
  fieldToVariables[field] = [varName, varName + '_rgb', varName + '_rgba'];
}

// If a field is a collection:
if (fieldPath.includes('list') || fieldPath.includes('array')) {
  fieldToVariables[field] = [singular(varName) + '_list'];
}
```

### Step 7: Build Reverse Mapping

Automatically build from forward mapping:

```javascript
const variableToFields = {};

for (const [field, variables] of Object.entries(fieldToVariables)) {
  for (const varName of variables) {
    if (!variableToFields[varName]) {
      variableToFields[varName] = [];
    }
    variableToFields[varName].push(field);
  }
}
```

### Step 8: Report Discrepancies

```javascript
const mappedVariables = new Set(
  Object.values(fieldToVariables)
    .flat()
    .concat(Object.keys(FIELD_TO_VARIABLES._derived))
);

const unmappedVariables = Array.from(registryVariables)
  .filter(v => !mappedVariables.has(v));

if (unmappedVariables.length > 0) {
  console.warn(`⚠️  ${unmappedVariables.length} variable(s) in registry not mapped:`);
  unmappedVariables.forEach(v => console.warn(`    - ${v}`));
}
```

## Testing Your Implementation

After implementing, verify with:

```bash
# Generate mapping documentation
npm run validate:mustache:mapping:doc

# Validate mapping against registry
npm run validate:mustache:mapping

# Run test suite
npm run test:scripts -- schema-to-variables-mapping.test.js
```

## Expected Results

When complete:
- ✅ All 171+ discovered variables are accounted for
- ✅ All schema fields are mapped (or marked as not generating variables)
- ✅ Reverse mapping is consistent with forward mapping
- ✅ Tests pass without errors
- ✅ Documentation can be generated without warnings

## Verification Checklist

Before considering this complete:

- [ ] Load schema and base schema successfully
- [ ] Extract all field paths (including nested ones like `design_system.colors.primary_color`)
- [ ] Flatten field names correctly (remove prefix, keep leaf name)
- [ ] Cross-reference with registry
- [ ] Build forward mapping (field → variables)
- [ ] Build reverse mapping (variable → fields)
- [ ] Include derived variables
- [ ] Calculate summary statistics accurately
- [ ] All tests pass
- [ ] No unmapped variables or unmapped fields (unless intentionally excluded)

## Hints

1. **Field naming:** Follow camelCase for schema, snake_case for variables
   - `primaryColor` (schema) → `primary_color` (variable)

2. **Nested objects:** Only include leaf properties as fields
   - Include: `design_system.colors.primary_color`
   - Skip: `design_system`, `design_system.colors` (parent objects)

3. **Collections:** If a field is a string array or object array, it typically generates a `_list` or `_array` variable
   - `theme_tags` (string) → `theme_tags` (variable)

4. **Derived variables:** Don't include in fieldToVariables; they're computed

5. **Case sensitivity:** Schema uses camelCase, variables use snake_case
   - Ensure consistent conversion

## Additional Resources

- [Schema: theme-config.schema.json](../.github/schemas/theme-config.schema.json)
- [Schema: base-config.schema.json](../.github/schemas/base-config.schema.json)
- [Registry: mustache-variables-registry.json](../scripts/mustache-variables-registry.json)
- [Tests](../scripts/__tests__/schema-to-variables-mapping.test.js)
- [Documentation](./MUSTACHE_VARIABLES.md)
