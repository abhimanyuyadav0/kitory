# Change anything

Start at the top. Go further down only when you need something more exact.

| I want to change | Use |
| --- | --- |
| A colour, corner, size or font everywhere | 1. Tokens |
| Everything, with my own brand name | 2. Your own theme |
| One kind of component | 3. Component variables |
| Anything else in a component | 4. Its class names |
| One single button or field | 5. `className`, `style`, `classNames`, `styles` |
| The size or kind used when I write nothing | 6. Default props |
| The icons | 7. Icons |

## 1. Tokens

```css
:root, .kitory-root {
  --kitory-color-bg-brand: #7a1f5c;
  --kitory-color-bg-brand-hover: #5e1546;
  --kitory-color-text-on-brand: #fff;
  --kitory-radius-medium: 4px;
  --kitory-control-medium: 44px;
  --kitory-font-family: "My Font", sans-serif;
}
```

Write both `:root` and `.kitory-root`. A provider with a `theme` or `mode` sets its colours again, so a colour set on `:root` alone would stop there.

When you change a filled colour, change the text on it too (`text-on-brand`). In dark mode that text is dark by default.

Different colours in dark:

```css
[data-kitory-mode="dark"] { --kitory-color-bg-brand: #e79ac8; --kitory-color-text-on-brand: #2d0a20; }
```

From React, for one part of the page:

```tsx
<KitoryProvider tokens={{ 'color-bg-brand': '#7a1f5c', 'radius-medium': '4px' }}>
```

Colour names, each starting with `--kitory-color-`: `bg-page` `bg-surface` `bg-raised` `bg-sunken` `bg-hover` `bg-disabled` `bg-track` `bg-inverse` `bg-scrim` `bg-brand` `bg-brand-hover` `bg-brand-soft` `bg-danger` `bg-danger-hover` `bg-danger-soft` `bg-success` `bg-success-soft` `bg-warning` `bg-warning-soft` `bg-info` `bg-info-soft` `text-default` `text-muted` `text-subtle` `text-disabled` `text-inverse` `text-on-brand` `text-on-danger` `text-brand` `text-success` `text-warning` `text-danger` `text-info` `border-default` `border-strong` `border-brand` `border-danger` `border-focus` `chart-1` `chart-2` `chart-3` `chart-4`

Other tokens: `--kitory-space-2` to `-64`, `--kitory-radius-small|medium|large|full`, `--kitory-control-small|medium|large` (heights), `--kitory-text-display|title-large|title-medium|heading|body|small|caption` (written as `size/line-height`), `--kitory-font-family`, `--kitory-shadow-small|medium|large`, `--kitory-speed`, `--kitory-popup-gap`.

## 2. Your own theme

Give eleven steps from light to dark. Every brand colour, in light and dark, comes from them.

```css
[data-kitory-theme="lotus"] {
  --kitory-brand-50: #fff3f9;  --kitory-brand-100: #ffe4f2; --kitory-brand-200: #fbcae5; --kitory-brand-300: #f1a9d1;
  --kitory-brand-400: #db84b6; --kitory-brand-500: #bc6398; --kitory-brand-600: #9b467a; --kitory-brand-700: #813263;
  --kitory-brand-800: #66224d; --kitory-brand-900: #4a1537; --kitory-brand-950: #2d0a20;
}
```

```tsx
<KitoryProvider theme="lotus">
```

White text sits on step 600 in light mode, so keep that step dark enough to read.

## 3. Component variables

```css
:root {
  --kitory-button-radius: 999px;          /* every button */
  --kitory-button-primary-bg: #0f6b4f;    /* only the main kind */
  --kitory-sidebar-width: 300px;
}
.checkout { --kitory-button-height: 56px; } /* only inside .checkout */
```

The full list is at the end of this page.

## 4. Class names

Every part has a fixed class name: `kitory-button`, `kitory-button__label`, `kitory-table__cell`. Kinds, sizes and states are data attributes.

```css
.kitory-button[data-kind="secondary"] { border-width: 2px; }
.kitory-button[data-size="large"] .kitory-button__label { letter-spacing: 0.02em; }
.kitory-nav-item[data-active] { font-weight: 700; }
```

Every rule in Kitory weighs the same as one class. So one class of yours is enough, as long as your CSS loads after `kitory/styles.css`. If you cannot control the order, use `kitory/styles.layer.css`: CSS outside a layer always beats CSS inside one, in any order.

With `styles.layer.css`, a reset such as `* { padding: 0 }` also beats the library. Put it in a layer:

```css
@layer reset { * { margin: 0; padding: 0; box-sizing: border-box; } }
```

With Tailwind 4, set the order once at the top of your main CSS file. Then Tailwind classes such as `px-8` work on every component:

```css
@layer theme, base, kitory, components, utilities;
@import "tailwindcss";
@import "kitory/styles.layer.css";
```

## 5. One component

```tsx
<Button className="my-button" style={{ '--kitory-button-radius': '0' }}>Save</Button>

<Button classNames={{ label: styles.label, start: styles.icon }} styles={{ label: { fontWeight: 700 } }}>Save</Button>
```

Most components with inner parts take `classNames` and `styles`. Your editor lists the part names.

`Button`, `IconButton`, `Card`, `ListItem` and `NavItem` also take `as`, to render another element: `<Button as={Link} href="/">`.

## 6. Default props

```tsx
<KitoryProvider defaults={{
  Button: { size: 'small', className: 'my-button' },
  Dialog: { size: 'large' },
  DatePicker: { weekStart: 0, locale: 'hi-IN' },
}}>
```

A prop on the component still wins. Classes are added together.

## 7. Icons

```tsx
<KitoryProvider icons={{ check: <MyCheck />, x: <MyClose /> }}>
```

`--kitory-icon-size` sets the size.

## What CSS cannot change

- Page widths where the layout changes for phones (767px for the sidebar and top bar, 600px for tables and steps, 480px for dialogs and page numbers) are fixed. Browsers do not allow variables there. Write your own `@media` rule for another width.
- Chart shapes are drawn by code. Use `height`, `color` in `series` and the chart variables.

## All 285 component variables

### Accordion

| Variable | If you leave it out |
| --- | --- |
| `--kitory-accordion-border` | `--kitory-color-border-default` |
| `--kitory-accordion-padding` | `12px 4px` |

### Alert

| Variable | If you leave it out |
| --- | --- |
| `--kitory-alert-bg` | `set by the kind` |
| `--kitory-alert-border` | `transparent` |
| `--kitory-alert-danger-bg` | `--kitory-color-bg-danger-soft` |
| `--kitory-alert-danger-text` | `--kitory-color-text-danger` |
| `--kitory-alert-info-bg` | `--kitory-color-bg-info-soft` |
| `--kitory-alert-info-text` | `--kitory-color-text-info` |
| `--kitory-alert-padding` | `12px 16px` |
| `--kitory-alert-radius` | `10px` |
| `--kitory-alert-success-bg` | `--kitory-color-bg-success-soft` |
| `--kitory-alert-success-text` | `--kitory-color-text-success` |
| `--kitory-alert-text` | `--kitory-color-text-default` |
| `--kitory-alert-warning-bg` | `--kitory-color-bg-warning-soft` |
| `--kitory-alert-warning-text` | `--kitory-color-text-warning` |

### Avatar

| Variable | If you leave it out |
| --- | --- |
| `--kitory-avatar-bg` | `--kitory-color-bg-brand-soft` |
| `--kitory-avatar-extra-large-size` | `96px` |
| `--kitory-avatar-large-size` | `56px` |
| `--kitory-avatar-radius` | `50%` |
| `--kitory-avatar-size` | `40px` |
| `--kitory-avatar-small-size` | `28px` |
| `--kitory-avatar-square-radius` | `22%` |
| `--kitory-avatar-text` | `--kitory-color-text-brand` |

### Badge

| Variable | If you leave it out |
| --- | --- |
| `--kitory-badge-bg` | `--kitory-color-bg-hover` |
| `--kitory-badge-brand-bg` | `--kitory-color-bg-brand-soft` |
| `--kitory-badge-brand-text` | `--kitory-color-text-brand` |
| `--kitory-badge-danger-bg` | `--kitory-color-bg-danger-soft` |
| `--kitory-badge-danger-text` | `--kitory-color-text-danger` |
| `--kitory-badge-info-bg` | `--kitory-color-bg-info-soft` |
| `--kitory-badge-info-text` | `--kitory-color-text-info` |
| `--kitory-badge-padding` | `2px 8px` |
| `--kitory-badge-radius` | `--kitory-radius-full` |
| `--kitory-badge-success-bg` | `--kitory-color-bg-success-soft` |
| `--kitory-badge-success-text` | `--kitory-color-text-success` |
| `--kitory-badge-text` | `--kitory-color-text-default` |
| `--kitory-badge-warning-bg` | `--kitory-color-bg-warning-soft` |
| `--kitory-badge-warning-text` | `--kitory-color-text-warning` |

### Bottom sheet

| Variable | If you leave it out |
| --- | --- |
| `--kitory-bottom-sheet-radius` | `20px 20px 0 0` |
| `--kitory-bottom-sheet-width` | `560px` |

### Button

| Variable | If you leave it out |
| --- | --- |
| `--kitory-button-bg` | `transparent` |
| `--kitory-button-border` | `transparent` |
| `--kitory-button-danger-bg` | `var(--kitory-button-bg, --kitory-color-bg-danger)` |
| `--kitory-button-danger-border` | `var(--kitory-button-border, transparent)` |
| `--kitory-button-danger-hover-bg` | `var(--kitory-button-hover-bg, --kitory-color-bg-danger-hover)` |
| `--kitory-button-danger-text` | `var(--kitory-button-text, --kitory-color-text-on-danger)` |
| `--kitory-button-disabled-bg` | `--kitory-color-bg-disabled` |
| `--kitory-button-disabled-text` | `--kitory-color-text-disabled` |
| `--kitory-button-font` | `--kitory-text-body` |
| `--kitory-button-gap` | `8px` |
| `--kitory-button-height` | `--kitory-control-medium` |
| `--kitory-button-hover-bg` | `--kitory-color-bg-hover` |
| `--kitory-button-large-font` | `--kitory-text-body` |
| `--kitory-button-large-height` | `--kitory-control-large` |
| `--kitory-button-large-padding` | `0 20px` |
| `--kitory-button-padding` | `0 16px` |
| `--kitory-button-primary-bg` | `var(--kitory-button-bg, --kitory-color-bg-brand)` |
| `--kitory-button-primary-border` | `var(--kitory-button-border, transparent)` |
| `--kitory-button-primary-hover-bg` | `var(--kitory-button-hover-bg, --kitory-color-bg-brand-hover)` |
| `--kitory-button-primary-text` | `var(--kitory-button-text, --kitory-color-text-on-brand)` |
| `--kitory-button-quiet-bg` | `var(--kitory-button-bg, transparent)` |
| `--kitory-button-quiet-border` | `var(--kitory-button-border, transparent)` |
| `--kitory-button-quiet-hover-bg` | `var(--kitory-button-hover-bg, --kitory-color-bg-hover)` |
| `--kitory-button-quiet-text` | `var(--kitory-button-text, --kitory-color-text-default)` |
| `--kitory-button-radius` | `--kitory-radius-medium` |
| `--kitory-button-secondary-bg` | `var(--kitory-button-bg, --kitory-color-bg-surface)` |
| `--kitory-button-secondary-border` | `var(--kitory-button-border, --kitory-color-border-strong)` |
| `--kitory-button-secondary-hover-bg` | `var(--kitory-button-hover-bg, --kitory-color-bg-hover)` |
| `--kitory-button-secondary-text` | `var(--kitory-button-text, --kitory-color-text-default)` |
| `--kitory-button-small-font` | `--kitory-text-small` |
| `--kitory-button-small-height` | `--kitory-control-small` |
| `--kitory-button-small-padding` | `0 12px` |
| `--kitory-button-soft-bg` | `var(--kitory-button-bg, --kitory-color-bg-brand-soft)` |
| `--kitory-button-soft-border` | `var(--kitory-button-border, transparent)` |
| `--kitory-button-soft-hover-bg` | `var(--kitory-button-hover-bg, color-mix(in srgb, --kitory-color-bg-brand 18%, --kitory-color-bg-brand-soft))` |
| `--kitory-button-soft-text` | `var(--kitory-button-text, --kitory-color-text-brand)` |
| `--kitory-button-text` | `--kitory-color-text-default` |
| `--kitory-button-weight` | `500` |

### Calendar

| Variable | If you leave it out |
| --- | --- |
| `--kitory-calendar-chosen-bg` | `--kitory-color-bg-brand` |
| `--kitory-calendar-chosen-text` | `--kitory-color-text-on-brand` |
| `--kitory-calendar-day-radius` | `--kitory-radius-medium` |
| `--kitory-calendar-day-size` | `38px` |
| `--kitory-calendar-padding` | `12px` |
| `--kitory-calendar-range-bg` | `--kitory-color-bg-brand-soft` |
| `--kitory-calendar-today-border` | `--kitory-color-border-brand` |
| `--kitory-calendar-width` | `304px` |

### Card

| Variable | If you leave it out |
| --- | --- |
| `--kitory-card-bg` | `--kitory-color-bg-surface` |
| `--kitory-card-border` | `--kitory-color-border-default` |
| `--kitory-card-hover-bg` | `--kitory-color-bg-surface` |
| `--kitory-card-hover-border` | `--kitory-color-border-strong` |
| `--kitory-card-padding` | `20px` |
| `--kitory-card-radius` | `--kitory-radius-large` |
| `--kitory-card-shadow` | `none` |
| `--kitory-card-title-font` | `--kitory-text-heading` |

### Chart

| Variable | If you leave it out |
| --- | --- |
| `--kitory-chart-grid` | `--kitory-color-border-default` |
| `--kitory-chart-hint-bg` | `--kitory-color-bg-raised` |

### Check

| Variable | If you leave it out |
| --- | --- |
| `--kitory-check-bg` | `--kitory-color-bg-surface` |
| `--kitory-check-border` | `--kitory-color-border-strong` |
| `--kitory-check-gap` | `10px` |
| `--kitory-check-mark` | `--kitory-color-text-on-brand` |
| `--kitory-check-on-bg` | `--kitory-color-bg-brand` |
| `--kitory-check-size` | `20px` |

### Checkbox

| Variable | If you leave it out |
| --- | --- |
| `--kitory-checkbox-radius` | `5px` |

### Choice card

| Variable | If you leave it out |
| --- | --- |
| `--kitory-choice-card-border` | `--kitory-color-border-brand` |

### Code input

| Variable | If you leave it out |
| --- | --- |
| `--kitory-code-input-gap` | `8px` |
| `--kitory-code-input-height` | `52px` |
| `--kitory-code-input-width` | `44px` |

### Company switcher

| Variable | If you leave it out |
| --- | --- |
| `--kitory-company-switcher-bg` | `--kitory-color-bg-surface` |
| `--kitory-company-switcher-border` | `--kitory-color-border-default` |
| `--kitory-company-switcher-radius` | `10px` |

### Count

| Variable | If you leave it out |
| --- | --- |
| `--kitory-count-bg` | `--kitory-color-bg-brand-soft` |
| `--kitory-count-radius` | `--kitory-radius-full` |
| `--kitory-count-text` | `--kitory-color-text-brand` |

### Dialog

| Variable | If you leave it out |
| --- | --- |
| `--kitory-dialog-large-width` | `800px` |
| `--kitory-dialog-medium-width` | `560px` |
| `--kitory-dialog-radius` | `--kitory-radius-large` |
| `--kitory-dialog-small-width` | `400px` |
| `--kitory-dialog-width` | `var(--kitory-dialog-medium-width, 560px)` |

### Divider

| Variable | If you leave it out |
| --- | --- |
| `--kitory-divider-color` | `--kitory-color-border-default` |
| `--kitory-divider-space` | `0` |

### Empty

| Variable | If you leave it out |
| --- | --- |
| `--kitory-empty-icon` | `--kitory-color-text-subtle` |
| `--kitory-empty-icon-bg` | `--kitory-color-bg-sunken` |
| `--kitory-empty-padding` | `40px 24px` |

### Field

| Variable | If you leave it out |
| --- | --- |
| `--kitory-field-bg` | `--kitory-color-bg-surface` |
| `--kitory-field-border` | `--kitory-color-border-strong` |
| `--kitory-field-disabled-bg` | `--kitory-color-bg-disabled` |
| `--kitory-field-error-border` | `--kitory-color-border-danger` |
| `--kitory-field-error-text` | `--kitory-color-text-danger` |
| `--kitory-field-focus-border` | `--kitory-color-border-focus` |
| `--kitory-field-focus-shadow` | `0 0 0 1px --kitory-color-border-focus` |
| `--kitory-field-gap` | `6px` |
| `--kitory-field-height` | `--kitory-control-medium` |
| `--kitory-field-help-text` | `--kitory-color-text-subtle` |
| `--kitory-field-hover-border` | `--kitory-color-text-muted` |
| `--kitory-field-icon` | `--kitory-color-text-subtle` |
| `--kitory-field-label-font` | `--kitory-text-small` |
| `--kitory-field-label-text` | `--kitory-color-text-default` |
| `--kitory-field-label-weight` | `500` |
| `--kitory-field-large-height` | `--kitory-control-large` |
| `--kitory-field-large-padding` | `0 14px` |
| `--kitory-field-padding` | `0 12px` |
| `--kitory-field-placeholder` | `--kitory-color-text-subtle` |
| `--kitory-field-radius` | `--kitory-radius-medium` |
| `--kitory-field-small-height` | `--kitory-control-small` |
| `--kitory-field-small-padding` | `0 10px` |
| `--kitory-field-text` | `--kitory-color-text-default` |

### File upload

| Variable | If you leave it out |
| --- | --- |
| `--kitory-file-upload-bg` | `--kitory-color-bg-surface` |
| `--kitory-file-upload-border` | `--kitory-color-border-strong` |
| `--kitory-file-upload-hover-bg` | `--kitory-color-bg-hover` |
| `--kitory-file-upload-padding` | `24px` |
| `--kitory-file-upload-radius` | `10px` |

### Icon button

| Variable | If you leave it out |
| --- | --- |
| `--kitory-icon-button-large-size` | `--kitory-control-large` |
| `--kitory-icon-button-size` | `--kitory-control-medium` |
| `--kitory-icon-button-small-size` | `--kitory-control-small` |

### List

| Variable | If you leave it out |
| --- | --- |
| `--kitory-list-border` | `--kitory-color-border-default` |

### List item

| Variable | If you leave it out |
| --- | --- |
| `--kitory-list-item-hover-bg` | `--kitory-color-bg-hover` |
| `--kitory-list-item-padding` | `10px 16px` |

### Menu

| Variable | If you leave it out |
| --- | --- |
| `--kitory-menu-danger-hover-bg` | `--kitory-color-bg-danger-soft` |
| `--kitory-menu-danger-text` | `--kitory-color-text-danger` |

### Nav item

| Variable | If you leave it out |
| --- | --- |
| `--kitory-nav-item-active-bg` | `--kitory-color-bg-brand-soft` |
| `--kitory-nav-item-active-text` | `--kitory-color-text-brand` |
| `--kitory-nav-item-height` | `40px` |
| `--kitory-nav-item-hover-bg` | `--kitory-color-bg-hover` |
| `--kitory-nav-item-padding` | `8px 12px` |
| `--kitory-nav-item-radius` | `--kitory-radius-medium` |
| `--kitory-nav-item-text` | `--kitory-color-text-muted` |

### Number card

| Variable | If you leave it out |
| --- | --- |
| `--kitory-number-card-font` | `--kitory-text-title-large` |

### Option

| Variable | If you leave it out |
| --- | --- |
| `--kitory-option-height` | `40px` |
| `--kitory-option-hover-bg` | `--kitory-color-bg-hover` |
| `--kitory-option-radius` | `--kitory-radius-small` |
| `--kitory-option-text` | `--kitory-color-text-default` |

### Overlay

| Variable | If you leave it out |
| --- | --- |
| `--kitory-overlay-backdrop` | `rgb(10 13 18 / .5)` |
| `--kitory-overlay-bg` | `--kitory-color-bg-raised` |
| `--kitory-overlay-body-padding` | `4px 24px 24px` |
| `--kitory-overlay-footer-border` | `--kitory-color-border-default` |
| `--kitory-overlay-footer-padding` | `16px 24px` |
| `--kitory-overlay-header-padding` | `20px 24px 12px` |
| `--kitory-overlay-shadow` | `--kitory-shadow-large` |
| `--kitory-overlay-title-font` | `--kitory-text-heading` |

### Pagination

| Variable | If you leave it out |
| --- | --- |
| `--kitory-pagination-active-bg` | `--kitory-color-bg-brand-soft` |
| `--kitory-pagination-active-text` | `--kitory-color-text-brand` |
| `--kitory-pagination-radius` | `--kitory-radius-medium` |

### Popover

| Variable | If you leave it out |
| --- | --- |
| `--kitory-popover-padding` | `12px 16px 16px` |
| `--kitory-popover-width` | `320px` |

### Popup

| Variable | If you leave it out |
| --- | --- |
| `--kitory-popup-bg` | `--kitory-color-bg-raised` |
| `--kitory-popup-border` | `--kitory-color-border-default` |
| `--kitory-popup-max-height` | `320px` |
| `--kitory-popup-min-width` | `200px` |
| `--kitory-popup-padding` | `6px` |
| `--kitory-popup-radius` | `10px` |
| `--kitory-popup-shadow` | `--kitory-shadow-medium` |

### Progress

| Variable | If you leave it out |
| --- | --- |
| `--kitory-progress-bar` | `--kitory-color-bg-brand` |
| `--kitory-progress-done-bar` | `--kitory-color-bg-success` |
| `--kitory-progress-height` | `8px` |
| `--kitory-progress-track` | `--kitory-color-bg-track` |

### Root

| Variable | If you leave it out |
| --- | --- |
| `--kitory-root-bg` | `--kitory-color-bg-page` |

### Side panel

| Variable | If you leave it out |
| --- | --- |
| `--kitory-side-panel-large-width` | `640px` |
| `--kitory-side-panel-medium-width` | `440px` |
| `--kitory-side-panel-small-width` | `320px` |
| `--kitory-side-panel-width` | `var(--kitory-side-panel-medium-width, 440px)` |

### Sidebar

| Variable | If you leave it out |
| --- | --- |
| `--kitory-sidebar-bg` | `--kitory-color-bg-surface` |
| `--kitory-sidebar-border` | `--kitory-color-border-default` |
| `--kitory-sidebar-narrow-width` | `72px` |
| `--kitory-sidebar-padding` | `16px 12px` |
| `--kitory-sidebar-text` | `--kitory-color-text-default` |
| `--kitory-sidebar-width` | `264px` |

### Skeleton

| Variable | If you leave it out |
| --- | --- |
| `--kitory-skeleton-bg` | `--kitory-color-bg-track` |

### Slider

| Variable | If you leave it out |
| --- | --- |
| `--kitory-slider-fill` | `--kitory-color-bg-brand` |
| `--kitory-slider-thumb` | `--kitory-color-bg-surface` |
| `--kitory-slider-track` | `--kitory-color-bg-track` |

### Spinner

| Variable | If you leave it out |
| --- | --- |
| `--kitory-spinner-color` | `--kitory-color-bg-brand` |
| `--kitory-spinner-size` | `20px` |

### Stars

| Variable | If you leave it out |
| --- | --- |
| `--kitory-stars-off` | `--kitory-color-border-strong` |
| `--kitory-stars-on` | `--kitory-color-bg-warning` |

### Status

| Variable | If you leave it out |
| --- | --- |
| `--kitory-status-away` | `--kitory-color-bg-warning` |
| `--kitory-status-busy` | `--kitory-color-bg-danger` |
| `--kitory-status-offline` | `--kitory-color-border-strong` |
| `--kitory-status-online` | `--kitory-color-bg-success` |
| `--kitory-status-ring` | `--kitory-color-bg-surface` |

### Steps

| Variable | If you leave it out |
| --- | --- |
| `--kitory-steps-done` | `--kitory-color-bg-brand` |
| `--kitory-steps-now` | `--kitory-color-bg-brand` |

### Strength

| Variable | If you leave it out |
| --- | --- |
| `--kitory-strength-fair` | `--kitory-color-bg-warning` |
| `--kitory-strength-good` | `--kitory-color-bg-success` |
| `--kitory-strength-weak` | `--kitory-color-bg-danger` |

### Switch

| Variable | If you leave it out |
| --- | --- |
| `--kitory-switch-bg` | `--kitory-color-border-strong` |
| `--kitory-switch-height` | `24px` |
| `--kitory-switch-on-bg` | `--kitory-color-bg-brand` |
| `--kitory-switch-on-thumb` | `--kitory-color-text-on-brand` |
| `--kitory-switch-thumb` | `--kitory-white` |
| `--kitory-switch-width` | `40px` |

### Tab bar

| Variable | If you leave it out |
| --- | --- |
| `--kitory-tab-bar-active-text` | `--kitory-color-text-brand` |
| `--kitory-tab-bar-bg` | `--kitory-color-bg-surface` |
| `--kitory-tab-bar-border` | `--kitory-color-border-default` |
| `--kitory-tab-bar-text` | `--kitory-color-text-subtle` |

### Table

| Variable | If you leave it out |
| --- | --- |
| `--kitory-table-bg` | `--kitory-color-bg-surface` |
| `--kitory-table-border` | `--kitory-color-border-default` |
| `--kitory-table-cell-padding` | `12px 16px` |
| `--kitory-table-head-bg` | `--kitory-color-bg-sunken` |
| `--kitory-table-head-padding` | `10px 16px` |
| `--kitory-table-head-text` | `--kitory-color-text-subtle` |
| `--kitory-table-radius` | `--kitory-radius-large` |
| `--kitory-table-row-chosen-bg` | `--kitory-color-bg-brand-soft` |
| `--kitory-table-row-hover-bg` | `--kitory-color-bg-hover` |

### Tabs

| Variable | If you leave it out |
| --- | --- |
| `--kitory-tabs-active-text` | `--kitory-color-text-brand` |
| `--kitory-tabs-gap` | `24px` |
| `--kitory-tabs-line` | `--kitory-color-bg-brand` |
| `--kitory-tabs-panel-space` | `20px` |
| `--kitory-tabs-pill-active-bg` | `--kitory-color-bg-raised` |
| `--kitory-tabs-pill-bg` | `--kitory-color-bg-sunken` |
| `--kitory-tabs-pill-border` | `--kitory-color-border-default` |
| `--kitory-tabs-pill-radius` | `10px` |
| `--kitory-tabs-text` | `--kitory-color-text-subtle` |
| `--kitory-tabs-vertical-width` | `200px` |

### Tag

| Variable | If you leave it out |
| --- | --- |
| `--kitory-tag-bg` | `--kitory-color-bg-hover` |
| `--kitory-tag-border` | `transparent` |
| `--kitory-tag-chosen-bg` | `--kitory-color-bg-brand-soft` |
| `--kitory-tag-chosen-text` | `--kitory-color-text-brand` |
| `--kitory-tag-height` | `28px` |
| `--kitory-tag-padding` | `0 10px` |
| `--kitory-tag-radius` | `--kitory-radius-full` |
| `--kitory-tag-text` | `--kitory-color-text-default` |

### Timeline

| Variable | If you leave it out |
| --- | --- |
| `--kitory-timeline-done` | `--kitory-color-bg-brand` |
| `--kitory-timeline-line` | `--kitory-color-border-default` |

### Toast

| Variable | If you leave it out |
| --- | --- |
| `--kitory-toast-bg` | `--kitory-color-bg-inverse` |
| `--kitory-toast-danger-icon-bg` | `--kitory-color-bg-danger` |
| `--kitory-toast-offset` | `24px` |
| `--kitory-toast-padding` | `10px 14px` |
| `--kitory-toast-radius` | `10px` |
| `--kitory-toast-shadow` | `--kitory-shadow-large` |
| `--kitory-toast-success-icon` | `--kitory-color-text-inverse` |
| `--kitory-toast-success-icon-bg` | `--kitory-color-bg-success` |
| `--kitory-toast-text` | `--kitory-color-text-inverse` |
| `--kitory-toast-width` | `440px` |

### Tooltip

| Variable | If you leave it out |
| --- | --- |
| `--kitory-tooltip-bg` | `--kitory-color-bg-inverse` |
| `--kitory-tooltip-padding` | `6px 10px` |
| `--kitory-tooltip-radius` | `--kitory-radius-small` |
| `--kitory-tooltip-text` | `--kitory-color-text-inverse` |
| `--kitory-tooltip-width` | `260px` |

### Top bar

| Variable | If you leave it out |
| --- | --- |
| `--kitory-top-bar-bg` | `--kitory-color-bg-surface` |
| `--kitory-top-bar-border` | `--kitory-color-border-default` |
| `--kitory-top-bar-height` | `64px` |
| `--kitory-top-bar-link` | `--kitory-color-text-muted` |
| `--kitory-top-bar-link-active` | `--kitory-color-text-brand` |
| `--kitory-top-bar-padding` | `0 24px` |
| `--kitory-top-bar-text` | `--kitory-color-text-default` |
