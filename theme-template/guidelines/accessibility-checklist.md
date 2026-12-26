# Accessibility Checklist (WCAG 2.2 AA)

## Keyboard Navigation

- [ ] All interactive elements are keyboard accessible
- [ ] Tab order is logical and matches visual flow
- [ ] Focus indicators are visible and clear
- [ ] No keyboard traps

## Color and Contrast

- [ ] Text contrast is at least 4.5:1 for normal text
- [ ] Large text (18pt+) contrast is at least 3:1
- [ ] Color alone is not used to convey information

## Text and Readability

- [ ] All images have descriptive alt text
- [ ] Text is readable with 200% zoom
- [ ] Font size is at least 12px or equivalent
- [ ] Line spacing is at least 1.5x font size

## Forms and Inputs

- [ ] Form fields have associated labels
- [ ] Error messages are clear and specific
- [ ] Required fields are marked
- [ ] Error messages are linked to fields

## Headings and Structure

- [ ] Heading hierarchy is correct (h1 → h2 → h3, no skips)
- [ ] Only one h1 per page
- [ ] Content structure is logical without styles

## Links and Navigation

- [ ] Link text is descriptive (not "click here")
- [ ] Link purpose is clear from context or link text alone
- [ ] Navigation is consistent across all pages

## Testing

Run automated tests:
```bash
npm test   # Includes axe-core accessibility checks
```

## Resources

- [WCAG 2.2 Guidelines](https://www.w3.org/WAI/WCAG22/quickref/)
- [WebAIM](https://webaim.org/)
- [The A11Y Project](https://www.a11yproject.com/)
