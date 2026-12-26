# CSS Architecture for {{theme_name}}

## Prefer theme.json

All styling should be defined in `theme.json` when possible:

- Global colors
- Typography settings
- Spacing units
- Border radii
- Shadow definitions
- Responsive breakpoints

This keeps the theme consistent and editable in the Site Editor.

## Custom CSS Guidelines

Custom CSS should be minimal. When needed, follow these rules:

### BEM Naming Convention

Block Element Modifier (BEM) naming prevents style conflicts:

```scss
.site-header { }                    // Block
.site-header__logo { }              // Element
.site-header__logo--small { }       // Modifier
.site-header__nav-item--active { }  // Can have multiple words
```

### File Organization

```
styles/
├── blocks/              // Custom block styles
│   ├── hero.scss
│   └── card.scss
├── components/          // Reusable component styles
│   ├── buttons.scss
│   └── forms.scss
├── layout.scss          // Page layout styles
├── typography.scss      // Global typography
└── theme.scss           // Main stylesheet that imports all
```

### CSS Variables

Use CSS custom properties for values not in `theme.json`:

```scss
:root {
  --spacing-unit: 0.5rem;
  --transition-fast: 150ms ease-in-out;
}
```

### Avoid

- IDs for styling (use classes)
- `!important` (rarely needed)
- Inline styles
- Global styles without namespacing
- Duplicate styles across files

## Responsive Design

Define breakpoints in `theme.json` and reference them in SCSS:

```scss
@media (max-width: 782px) {
  .site-header {
    flex-direction: column;
  }
}
```

## Resources

- [BEM Methodology](https://bem.info/en/)
- [MDN: CSS Best Practices](https://developer.mozilla.org/en-US/docs/Learn/CSS)
- [WordPress: Block Theme Documentation](https://developer.wordpress.org/themes/block-themes/)
