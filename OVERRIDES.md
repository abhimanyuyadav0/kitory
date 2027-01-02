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
:root, .brickory-root {
  --brickory-color-bg-brand: #7a1f5c;
  --brickory-color-bg-brand-hover: #5e1546;
  --brickory-color-text-on-brand: #fff;
  --brickory-radius-medium: 4px;
  --brickory-control-medium: 44px;
  --brickory-font-family: "My Font", sans-serif;
}
```

Write both `:root` and `.brickory-root`. A provider with a `theme` or `mode` sets its colours again, so a colour set on `:root` alone would stop there.

When you change a filled colour, change the text on it too (`text-on-brand`). In dark mode that text is dark by default.

Different colours in dark:

```css
[data-brickory-mode="dark"] { --brickory-color-bg-brand: #e79ac8; --brickory-color-text-on-brand: #2d0a20; }
```

From React, for one part of the page:

```tsx
<BrickoryProvider tokens={{ 'color-bg-brand': '#7a1f5c', 'radius-medium': '4px' }}>
```

Colour names, each starting with `--brickory-color-`: `bg-page` `bg-surface` `bg-raised` `bg-sunken` `bg-hover` `bg-disabled` `bg-track` `bg-inverse` `bg-scrim` `bg-brand` `bg-brand-hover` `bg-brand-soft` `bg-danger` `bg-danger-hover` `bg-danger-soft` `bg-success` `bg-success-soft` `bg-warning` `bg-warning-soft` `bg-info` `bg-info-soft` `text-default` `text-muted` `text-subtle` `text-disabled` `text-inverse` `text-on-brand` `text-on-danger` `text-brand` `text-success` `text-warning` `text-danger` `text-info` `border-default` `border-strong` `border-brand` `border-danger` `border-focus` `chart-1` `chart-2` `chart-3` `chart-4`

Other tokens: `--brickory-space-2` to `-64`, `--brickory-radius-small|medium|large|full`, `--brickory-control-small|medium|large` (heights), `--brickory-text-display|title-large|title-medium|heading|body|small|caption` (written as `size/line-height`), `--brickory-font-family`, `--brickory-shadow-small|medium|large`, `--brickory-speed`, `--brickory-popup-gap`.

## 2. Your own theme

Give eleven steps from light to dark. Every brand colour, in light and dark, comes from them.

```css
[data-brickory-theme="lotus"] {
  --brickory-brand-50: #fff3f9;  --brickory-brand-100: #ffe4f2; --brickory-brand-200: #fbcae5; --brickory-brand-300: #f1a9d1;
  --brickory-brand-400: #db84b6; --brickory-brand-500: #bc6398; --brickory-brand-600: #9b467a; --brickory-brand-700: #813263;
  --brickory-brand-800: #66224d; --brickory-brand-900: #4a1537; --brickory-brand-950: #2d0a20;
}
```

```tsx
<BrickoryProvider theme="lotus">
```

White text sits on step 600 in light mode, so keep that step dark enough to read.

## 3. Component variables

```css
:root {
  --brickory-button-radius: 999px;          /* every button */
  --brickory-button-primary-bg: #0f6b4f;    /* only the main kind */
  --brickory-sidebar-width: 300px;
}
.checkout { --brickory-button-height: 56px; } /* only inside .checkout */
```

The full list is at the end of this page.

## 4. Class names

Every part has a fixed class name: `brickory-button`, `brickory-button__label`, `brickory-table__cell`. Kinds, sizes and states are data attributes.

```css
.brickory-button[data-kind="secondary"] { border-width: 2px; }
.brickory-button[data-size="large"] .brickory-button__label { letter-spacing: 0.02em; }
.brickory-nav-item[data-active] { font-weight: 700; }
```

Every rule in Brickory weighs the same as one class. So one class of yours is enough, as long as your CSS loads after `brickory/styles.css`. If you cannot control the order, use `brickory/styles.layer.css`: CSS outside a layer always beats CSS inside one, in any order.

With `styles.layer.css`, a reset such as `* { padding: 0 }` also beats the library. Put it in a layer:

```css
@layer reset { * { margin: 0; padding: 0; box-sizing: border-box; } }
```

With Tailwind 4, set the order once at the top of your main CSS file. Then Tailwind classes such as `px-8` work on every component:

```css
@layer theme, base, brickory, components, utilities;
@import "tailwindcss";
@import "brickory/styles.layer.css";
```

## 5. One component

```tsx
<Button className="my-button" style={{ '--brickory-button-radius': '0' }}>Save</Button>

<Button classNames={{ label: styles.label, start: styles.icon }} styles={{ label: { fontWeight: 700 } }}>Save</Button>
```

Most components with inner parts take `classNames` and `styles`. Your editor lists the part names.

`Button`, `IconButton`, `Card`, `ListItem` and `NavItem` also take `as`, to render another element: `<Button as={Link} href="/">`.

## 6. Default props

```tsx
<BrickoryProvider defaults={{
  Button: { size: 'small', className: 'my-button' },
  Dialog: { size: 'large' },
  DatePicker: { weekStart: 0, locale: 'hi-IN' },
}}>
```

A prop on the component still wins. Classes are added together.

## 7. Icons

```tsx
<BrickoryProvider icons={{ check: <MyCheck />, x: <MyClose /> }}>
```

`--brickory-icon-size` sets the size.

## What CSS cannot change

- Page widths where the layout changes for phones (767px for the sidebar and top bar, 600px for tables and steps, 480px for dialogs and page numbers) are fixed. So is the 560px width of the component below which `EventCalendar` shows a list (use its `view` prop) and `ProjectTimeline` narrows its names. Browsers do not allow variables there. Write your own `@media` rule for another width. `SplitView` takes its width from the `narrowBelow` prop.
- The parts of `StackedBar` and the bars of `SmallChart` are as wide as their numbers say.
- Chart shapes are drawn by code. Use `height`, `color` in `series` and the chart variables.

## All 412 component variables

### Accordion

| Variable | If you leave it out |
| --- | --- |
| `--brickory-accordion-border` | `--brickory-color-border-default` |
| `--brickory-accordion-padding` | `12px 4px` |

### Alert

| Variable | If you leave it out |
| --- | --- |
| `--brickory-alert-bg` | `set by the kind` |
| `--brickory-alert-border` | `transparent` |
| `--brickory-alert-danger-bg` | `--brickory-color-bg-danger-soft` |
| `--brickory-alert-danger-text` | `--brickory-color-text-danger` |
| `--brickory-alert-info-bg` | `--brickory-color-bg-info-soft` |
| `--brickory-alert-info-text` | `--brickory-color-text-info` |
| `--brickory-alert-padding` | `12px 16px` |
| `--brickory-alert-radius` | `10px` |
| `--brickory-alert-success-bg` | `--brickory-color-bg-success-soft` |
| `--brickory-alert-success-text` | `--brickory-color-text-success` |
| `--brickory-alert-text` | `--brickory-color-text-default` |
| `--brickory-alert-warning-bg` | `--brickory-color-bg-warning-soft` |
| `--brickory-alert-warning-text` | `--brickory-color-text-warning` |

### Avatar

| Variable | If you leave it out |
| --- | --- |
| `--brickory-avatar-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-avatar-extra-large-size` | `96px` |
| `--brickory-avatar-large-size` | `56px` |
| `--brickory-avatar-radius` | `50%` |
| `--brickory-avatar-size` | `40px` |
| `--brickory-avatar-small-size` | `28px` |
| `--brickory-avatar-square-radius` | `22%` |
| `--brickory-avatar-text` | `--brickory-color-text-brand` |

### Badge

| Variable | If you leave it out |
| --- | --- |
| `--brickory-badge-bg` | `--brickory-color-bg-hover` |
| `--brickory-badge-brand-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-badge-brand-text` | `--brickory-color-text-brand` |
| `--brickory-badge-danger-bg` | `--brickory-color-bg-danger-soft` |
| `--brickory-badge-danger-text` | `--brickory-color-text-danger` |
| `--brickory-badge-info-bg` | `--brickory-color-bg-info-soft` |
| `--brickory-badge-info-text` | `--brickory-color-text-info` |
| `--brickory-badge-padding` | `2px 8px` |
| `--brickory-badge-radius` | `--brickory-radius-full` |
| `--brickory-badge-success-bg` | `--brickory-color-bg-success-soft` |
| `--brickory-badge-success-text` | `--brickory-color-text-success` |
| `--brickory-badge-text` | `--brickory-color-text-default` |
| `--brickory-badge-warning-bg` | `--brickory-color-bg-warning-soft` |
| `--brickory-badge-warning-text` | `--brickory-color-text-warning` |

### Board

| Variable | If you leave it out |
| --- | --- |
| `--brickory-board-card-bg` | `--brickory-color-bg-surface` |
| `--brickory-board-card-border` | `--brickory-color-border-default` |
| `--brickory-board-card-padding` | `12px` |
| `--brickory-board-card-radius` | `--brickory-radius-medium` |
| `--brickory-board-card-shadow` | `--brickory-shadow-small` |
| `--brickory-board-column-bg` | `--brickory-color-bg-sunken` |
| `--brickory-board-column-border` | `color-mix(in srgb, --brickory-color-border-default 60%, transparent)` |
| `--brickory-board-column-radius` | `--brickory-radius-large` |
| `--brickory-board-column-width` | `288px` |
| `--brickory-board-count-text` | `--brickory-color-text-subtle` |
| `--brickory-board-full-text` | `--brickory-color-text-danger` |
| `--brickory-board-gap` | `16px` |
| `--brickory-board-line` | `--brickory-color-bg-brand` |
| `--brickory-board-over-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-board-over-border` | `--brickory-color-border-brand` |

### Bottom sheet

| Variable | If you leave it out |
| --- | --- |
| `--brickory-bottom-sheet-radius` | `20px 20px 0 0` |
| `--brickory-bottom-sheet-width` | `560px` |

### Button

| Variable | If you leave it out |
| --- | --- |
| `--brickory-button-bg` | `transparent` |
| `--brickory-button-border` | `transparent` |
| `--brickory-button-danger-bg` | `var(--brickory-button-bg, --brickory-color-bg-danger)` |
| `--brickory-button-danger-border` | `var(--brickory-button-border, transparent)` |
| `--brickory-button-danger-hover-bg` | `var(--brickory-button-hover-bg, --brickory-color-bg-danger-hover)` |
| `--brickory-button-danger-text` | `var(--brickory-button-text, --brickory-color-text-on-danger)` |
| `--brickory-button-disabled-bg` | `--brickory-color-bg-disabled` |
| `--brickory-button-disabled-text` | `--brickory-color-text-disabled` |
| `--brickory-button-font` | `--brickory-text-body` |
| `--brickory-button-gap` | `8px` |
| `--brickory-button-height` | `--brickory-control-medium` |
| `--brickory-button-hover-bg` | `--brickory-color-bg-hover` |
| `--brickory-button-large-font` | `--brickory-text-body` |
| `--brickory-button-large-height` | `--brickory-control-large` |
| `--brickory-button-large-padding` | `0 20px` |
| `--brickory-button-padding` | `0 16px` |
| `--brickory-button-primary-bg` | `var(--brickory-button-bg, --brickory-color-bg-brand)` |
| `--brickory-button-primary-border` | `var(--brickory-button-border, transparent)` |
| `--brickory-button-primary-hover-bg` | `var(--brickory-button-hover-bg, --brickory-color-bg-brand-hover)` |
| `--brickory-button-primary-text` | `var(--brickory-button-text, --brickory-color-text-on-brand)` |
| `--brickory-button-quiet-bg` | `var(--brickory-button-bg, transparent)` |
| `--brickory-button-quiet-border` | `var(--brickory-button-border, transparent)` |
| `--brickory-button-quiet-hover-bg` | `var(--brickory-button-hover-bg, --brickory-color-bg-hover)` |
| `--brickory-button-quiet-text` | `var(--brickory-button-text, --brickory-color-text-default)` |
| `--brickory-button-radius` | `--brickory-radius-medium` |
| `--brickory-button-secondary-bg` | `var(--brickory-button-bg, --brickory-color-bg-surface)` |
| `--brickory-button-secondary-border` | `var(--brickory-button-border, --brickory-color-border-strong)` |
| `--brickory-button-secondary-hover-bg` | `var(--brickory-button-hover-bg, --brickory-color-bg-hover)` |
| `--brickory-button-secondary-text` | `var(--brickory-button-text, --brickory-color-text-default)` |
| `--brickory-button-small-font` | `--brickory-text-small` |
| `--brickory-button-small-height` | `--brickory-control-small` |
| `--brickory-button-small-padding` | `0 12px` |
| `--brickory-button-soft-bg` | `var(--brickory-button-bg, --brickory-color-bg-brand-soft)` |
| `--brickory-button-soft-border` | `var(--brickory-button-border, transparent)` |
| `--brickory-button-soft-hover-bg` | `var(--brickory-button-hover-bg, color-mix(in srgb, --brickory-color-bg-brand 18%, --brickory-color-bg-brand-soft))` |
| `--brickory-button-soft-text` | `var(--brickory-button-text, --brickory-color-text-brand)` |
| `--brickory-button-text` | `--brickory-color-text-default` |
| `--brickory-button-weight` | `500` |

### Calendar

| Variable | If you leave it out |
| --- | --- |
| `--brickory-calendar-chosen-bg` | `--brickory-color-bg-brand` |
| `--brickory-calendar-chosen-text` | `--brickory-color-text-on-brand` |
| `--brickory-calendar-day-radius` | `--brickory-radius-medium` |
| `--brickory-calendar-day-size` | `38px` |
| `--brickory-calendar-padding` | `12px` |
| `--brickory-calendar-range-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-calendar-today-border` | `--brickory-color-border-brand` |
| `--brickory-calendar-width` | `304px` |

### Card

| Variable | If you leave it out |
| --- | --- |
| `--brickory-card-bg` | `--brickory-color-bg-surface` |
| `--brickory-card-border` | `--brickory-color-border-default` |
| `--brickory-card-hover-bg` | `--brickory-color-bg-surface` |
| `--brickory-card-hover-border` | `--brickory-color-border-strong` |
| `--brickory-card-padding` | `20px` |
| `--brickory-card-radius` | `--brickory-radius-large` |
| `--brickory-card-shadow` | `none` |
| `--brickory-card-title-font` | `--brickory-text-heading` |

### Chart

| Variable | If you leave it out |
| --- | --- |
| `--brickory-chart-grid` | `--brickory-color-border-default` |
| `--brickory-chart-hint-bg` | `--brickory-color-bg-raised` |
| `--brickory-chart-one` | `--brickory-color-bg-brand` |

### Check

| Variable | If you leave it out |
| --- | --- |
| `--brickory-check-bg` | `--brickory-color-bg-surface` |
| `--brickory-check-border` | `--brickory-color-border-strong` |
| `--brickory-check-gap` | `10px` |
| `--brickory-check-mark` | `--brickory-color-text-on-brand` |
| `--brickory-check-on-bg` | `--brickory-color-bg-brand` |
| `--brickory-check-size` | `20px` |

### Checkbox

| Variable | If you leave it out |
| --- | --- |
| `--brickory-checkbox-radius` | `5px` |

### Choice card

| Variable | If you leave it out |
| --- | --- |
| `--brickory-choice-card-border` | `--brickory-color-border-brand` |

### Code input

| Variable | If you leave it out |
| --- | --- |
| `--brickory-code-input-gap` | `8px` |
| `--brickory-code-input-height` | `52px` |
| `--brickory-code-input-width` | `44px` |

### Company switcher

| Variable | If you leave it out |
| --- | --- |
| `--brickory-company-switcher-bg` | `--brickory-color-bg-surface` |
| `--brickory-company-switcher-border` | `--brickory-color-border-default` |
| `--brickory-company-switcher-radius` | `10px` |

### Count

| Variable | If you leave it out |
| --- | --- |
| `--brickory-count-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-count-radius` | `--brickory-radius-full` |
| `--brickory-count-text` | `--brickory-color-text-brand` |

### Dialog

| Variable | If you leave it out |
| --- | --- |
| `--brickory-dialog-large-width` | `800px` |
| `--brickory-dialog-medium-width` | `560px` |
| `--brickory-dialog-radius` | `--brickory-radius-large` |
| `--brickory-dialog-small-width` | `400px` |
| `--brickory-dialog-width` | `var(--brickory-dialog-medium-width, 560px)` |

### Divider

| Variable | If you leave it out |
| --- | --- |
| `--brickory-divider-color` | `--brickory-color-border-default` |
| `--brickory-divider-space` | `0` |

### Drag list

| Variable | If you leave it out |
| --- | --- |
| `--brickory-drag-list-gap` | `8px` |
| `--brickory-drag-list-handle` | `--brickory-color-text-subtle` |
| `--brickory-drag-list-item-bg` | `--brickory-color-bg-surface` |
| `--brickory-drag-list-item-border` | `--brickory-color-border-default` |
| `--brickory-drag-list-item-padding` | `10px 12px` |
| `--brickory-drag-list-item-radius` | `--brickory-radius-medium` |
| `--brickory-drag-list-line` | `--brickory-color-bg-brand` |

### Drag

| Variable | If you leave it out |
| --- | --- |
| `--brickory-drag-radius` | `--brickory-radius-medium` |
| `--brickory-drag-shadow` | `--brickory-shadow-large` |

### Empty

| Variable | If you leave it out |
| --- | --- |
| `--brickory-empty-icon` | `--brickory-color-text-subtle` |
| `--brickory-empty-icon-bg` | `--brickory-color-bg-sunken` |
| `--brickory-empty-padding` | `40px 24px` |

### Event calendar

| Variable | If you leave it out |
| --- | --- |
| `--brickory-event-calendar-bg` | `--brickory-color-bg-surface` |
| `--brickory-event-calendar-border` | `--brickory-color-border-default` |
| `--brickory-event-calendar-brand-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-event-calendar-brand-text` | `--brickory-color-text-brand` |
| `--brickory-event-calendar-danger-bg` | `--brickory-color-bg-danger-soft` |
| `--brickory-event-calendar-danger-text` | `--brickory-color-text-danger` |
| `--brickory-event-calendar-event-radius` | `--brickory-radius-small` |
| `--brickory-event-calendar-head-bg` | `--brickory-color-bg-sunken` |
| `--brickory-event-calendar-info-bg` | `--brickory-color-bg-info-soft` |
| `--brickory-event-calendar-info-text` | `--brickory-color-text-info` |
| `--brickory-event-calendar-more-text` | `--brickory-color-text-muted` |
| `--brickory-event-calendar-neutral-bg` | `--brickory-color-bg-hover` |
| `--brickory-event-calendar-neutral-text` | `--brickory-color-text-default` |
| `--brickory-event-calendar-outside-bg` | `--brickory-color-bg-page` |
| `--brickory-event-calendar-over-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-event-calendar-radius` | `--brickory-radius-large` |
| `--brickory-event-calendar-success-bg` | `--brickory-color-bg-success-soft` |
| `--brickory-event-calendar-success-text` | `--brickory-color-text-success` |
| `--brickory-event-calendar-today-bg` | `--brickory-color-bg-brand` |
| `--brickory-event-calendar-today-text` | `--brickory-color-text-on-brand` |
| `--brickory-event-calendar-warning-bg` | `--brickory-color-bg-warning-soft` |
| `--brickory-event-calendar-warning-text` | `--brickory-color-text-warning` |
| `--brickory-event-calendar-week-height` | `112px` |

### Field

| Variable | If you leave it out |
| --- | --- |
| `--brickory-field-bg` | `--brickory-color-bg-surface` |
| `--brickory-field-border` | `--brickory-color-border-strong` |
| `--brickory-field-disabled-bg` | `--brickory-color-bg-disabled` |
| `--brickory-field-error-border` | `--brickory-color-border-danger` |
| `--brickory-field-error-text` | `--brickory-color-text-danger` |
| `--brickory-field-focus-border` | `--brickory-color-border-focus` |
| `--brickory-field-focus-shadow` | `0 0 0 1px --brickory-color-border-focus` |
| `--brickory-field-gap` | `6px` |
| `--brickory-field-height` | `--brickory-control-medium` |
| `--brickory-field-help-text` | `--brickory-color-text-subtle` |
| `--brickory-field-hover-border` | `--brickory-color-text-muted` |
| `--brickory-field-icon` | `--brickory-color-text-subtle` |
| `--brickory-field-label-font` | `--brickory-text-small` |
| `--brickory-field-label-text` | `--brickory-color-text-default` |
| `--brickory-field-label-weight` | `500` |
| `--brickory-field-large-height` | `--brickory-control-large` |
| `--brickory-field-large-padding` | `0 14px` |
| `--brickory-field-padding` | `0 12px` |
| `--brickory-field-placeholder` | `--brickory-color-text-subtle` |
| `--brickory-field-radius` | `--brickory-radius-medium` |
| `--brickory-field-small-height` | `--brickory-control-small` |
| `--brickory-field-small-padding` | `0 10px` |
| `--brickory-field-text` | `--brickory-color-text-default` |

### File item

| Variable | If you leave it out |
| --- | --- |
| `--brickory-file-item-bar-bg` | `--brickory-color-bg-brand` |
| `--brickory-file-item-bar-height` | `4px` |
| `--brickory-file-item-bg` | `--brickory-color-bg-surface` |
| `--brickory-file-item-border` | `--brickory-color-border-default` |
| `--brickory-file-item-gap` | `8px` |
| `--brickory-file-item-icon-bg` | `--brickory-color-bg-sunken` |
| `--brickory-file-item-icon-box` | `40px` |
| `--brickory-file-item-icon-radius` | `--brickory-radius-small` |
| `--brickory-file-item-icon-text` | `--brickory-color-text-muted` |
| `--brickory-file-item-invalid-border` | `--brickory-color-border-danger` |
| `--brickory-file-item-invalid-icon-bg` | `--brickory-color-bg-danger-soft` |
| `--brickory-file-item-invalid-text` | `--brickory-color-text-danger` |
| `--brickory-file-item-name-text` | `--brickory-color-text-default` |
| `--brickory-file-item-note-text` | `--brickory-color-text-muted` |
| `--brickory-file-item-padding` | `12px` |
| `--brickory-file-item-radius` | `--brickory-radius-medium` |
| `--brickory-file-item-track-bg` | `--brickory-color-bg-track` |

### File upload

| Variable | If you leave it out |
| --- | --- |
| `--brickory-file-upload-bg` | `--brickory-color-bg-surface` |
| `--brickory-file-upload-border` | `--brickory-color-border-strong` |
| `--brickory-file-upload-hover-bg` | `--brickory-color-bg-hover` |
| `--brickory-file-upload-padding` | `24px` |
| `--brickory-file-upload-radius` | `10px` |

### Horizontal bar chart

| Variable | If you leave it out |
| --- | --- |
| `--brickory-horizontal-bar-chart-bar` | `var(--brickory-chart-one, --brickory-color-bg-brand)` |
| `--brickory-horizontal-bar-chart-bar-height` | `12px` |
| `--brickory-horizontal-bar-chart-gap` | `8px` |
| `--brickory-horizontal-bar-chart-hover-bg` | `--brickory-color-bg-hover` |
| `--brickory-horizontal-bar-chart-name-width` | `150px` |

### Icon button

| Variable | If you leave it out |
| --- | --- |
| `--brickory-icon-button-large-size` | `--brickory-control-large` |
| `--brickory-icon-button-size` | `--brickory-control-medium` |
| `--brickory-icon-button-small-size` | `--brickory-control-small` |

### List

| Variable | If you leave it out |
| --- | --- |
| `--brickory-list-border` | `--brickory-color-border-default` |

### List item

| Variable | If you leave it out |
| --- | --- |
| `--brickory-list-item-chosen-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-list-item-chosen-note-text` | `--brickory-color-text-muted` |
| `--brickory-list-item-chosen-picture-bg` | `--brickory-color-bg-surface` |
| `--brickory-list-item-hover-bg` | `--brickory-color-bg-hover` |
| `--brickory-list-item-padding` | `10px 16px` |

### Menu

| Variable | If you leave it out |
| --- | --- |
| `--brickory-menu-danger-hover-bg` | `--brickory-color-bg-danger-soft` |
| `--brickory-menu-danger-text` | `--brickory-color-text-danger` |

### Nav item

| Variable | If you leave it out |
| --- | --- |
| `--brickory-nav-item-active-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-nav-item-active-text` | `--brickory-color-text-brand` |
| `--brickory-nav-item-height` | `40px` |
| `--brickory-nav-item-hover-bg` | `--brickory-color-bg-hover` |
| `--brickory-nav-item-padding` | `8px 12px` |
| `--brickory-nav-item-radius` | `--brickory-radius-medium` |
| `--brickory-nav-item-text` | `--brickory-color-text-muted` |

### Number card

| Variable | If you leave it out |
| --- | --- |
| `--brickory-number-card-font` | `--brickory-text-title-large` |

### Option

| Variable | If you leave it out |
| --- | --- |
| `--brickory-option-height` | `40px` |
| `--brickory-option-hover-bg` | `--brickory-color-bg-hover` |
| `--brickory-option-radius` | `--brickory-radius-small` |
| `--brickory-option-text` | `--brickory-color-text-default` |

### Overlay

| Variable | If you leave it out |
| --- | --- |
| `--brickory-overlay-backdrop` | `rgb(10 13 18 / .5)` |
| `--brickory-overlay-bg` | `--brickory-color-bg-raised` |
| `--brickory-overlay-body-padding` | `4px 24px 24px` |
| `--brickory-overlay-footer-border` | `--brickory-color-border-default` |
| `--brickory-overlay-footer-padding` | `16px 24px` |
| `--brickory-overlay-header-padding` | `20px 24px 12px` |
| `--brickory-overlay-shadow` | `--brickory-shadow-large` |
| `--brickory-overlay-title-font` | `--brickory-text-heading` |

### Pagination

| Variable | If you leave it out |
| --- | --- |
| `--brickory-pagination-active-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-pagination-active-text` | `--brickory-color-text-brand` |
| `--brickory-pagination-radius` | `--brickory-radius-medium` |

### Popover

| Variable | If you leave it out |
| --- | --- |
| `--brickory-popover-padding` | `12px 16px 16px` |
| `--brickory-popover-width` | `320px` |

### Popup

| Variable | If you leave it out |
| --- | --- |
| `--brickory-popup-bg` | `--brickory-color-bg-raised` |
| `--brickory-popup-border` | `--brickory-color-border-default` |
| `--brickory-popup-max-height` | `320px` |
| `--brickory-popup-min-width` | `200px` |
| `--brickory-popup-padding` | `6px` |
| `--brickory-popup-radius` | `10px` |
| `--brickory-popup-shadow` | `--brickory-shadow-medium` |

### Progress

| Variable | If you leave it out |
| --- | --- |
| `--brickory-progress-bar` | `--brickory-color-bg-brand` |
| `--brickory-progress-done-bar` | `--brickory-color-bg-success` |
| `--brickory-progress-height` | `8px` |
| `--brickory-progress-track` | `--brickory-color-bg-track` |

### Project timeline

| Variable | If you leave it out |
| --- | --- |
| `--brickory-project-timeline-bar-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-project-timeline-bar-border` | `--brickory-color-border-brand` |
| `--brickory-project-timeline-bar-radius` | `--brickory-radius-small` |
| `--brickory-project-timeline-bg` | `--brickory-color-bg-surface` |
| `--brickory-project-timeline-border` | `--brickory-color-border-default` |
| `--brickory-project-timeline-head-bg` | `--brickory-color-bg-sunken` |
| `--brickory-project-timeline-height` | `480px` |
| `--brickory-project-timeline-mark` | `--brickory-color-bg-inverse` |
| `--brickory-project-timeline-month-width` | `140px` |
| `--brickory-project-timeline-name-width` | `240px` |
| `--brickory-project-timeline-narrow-name-width` | `132px` |
| `--brickory-project-timeline-progress` | `--brickory-color-bg-brand` |
| `--brickory-project-timeline-quarter-width` | `168px` |
| `--brickory-project-timeline-radius` | `--brickory-radius-large` |
| `--brickory-project-timeline-row-height` | `52px` |
| `--brickory-project-timeline-today` | `--brickory-color-bg-danger` |
| `--brickory-project-timeline-week-width` | `76px` |

### Root

| Variable | If you leave it out |
| --- | --- |
| `--brickory-root-bg` | `--brickory-color-bg-page` |

### Side panel

| Variable | If you leave it out |
| --- | --- |
| `--brickory-side-panel-large-width` | `640px` |
| `--brickory-side-panel-medium-width` | `440px` |
| `--brickory-side-panel-small-width` | `320px` |
| `--brickory-side-panel-width` | `var(--brickory-side-panel-medium-width, 440px)` |

### Sidebar

| Variable | If you leave it out |
| --- | --- |
| `--brickory-sidebar-bg` | `--brickory-color-bg-surface` |
| `--brickory-sidebar-border` | `--brickory-color-border-default` |
| `--brickory-sidebar-narrow-width` | `72px` |
| `--brickory-sidebar-padding` | `16px 12px` |
| `--brickory-sidebar-text` | `--brickory-color-text-default` |
| `--brickory-sidebar-width` | `264px` |

### Skeleton

| Variable | If you leave it out |
| --- | --- |
| `--brickory-skeleton-bg` | `--brickory-color-bg-track` |

### Slider

| Variable | If you leave it out |
| --- | --- |
| `--brickory-slider-fill` | `--brickory-color-bg-brand` |
| `--brickory-slider-thumb` | `--brickory-color-bg-surface` |
| `--brickory-slider-track` | `--brickory-color-bg-track` |

### Small chart

| Variable | If you leave it out |
| --- | --- |
| `--brickory-small-chart-bar` | `var(--_color, var(--brickory-chart-one, --brickory-color-bg-brand))` |
| `--brickory-small-chart-dot-size` | `6` |
| `--brickory-small-chart-empty-text` | `--brickory-color-text-subtle` |
| `--brickory-small-chart-line` | `var(--_color, var(--brickory-chart-one, --brickory-color-bg-brand))` |
| `--brickory-small-chart-line-width` | `2` |
| `--brickory-small-chart-quiet-bar` | `--brickory-color-border-strong` |

### Spinner

| Variable | If you leave it out |
| --- | --- |
| `--brickory-spinner-color` | `--brickory-color-bg-brand` |
| `--brickory-spinner-size` | `20px` |

### Split view

| Variable | If you leave it out |
| --- | --- |
| `--brickory-split-view-back-gap` | `16px` |
| `--brickory-split-view-back-text` | `--brickory-color-text-brand` |
| `--brickory-split-view-bg` | `--brickory-color-bg-surface` |
| `--brickory-split-view-border` | `--brickory-color-border-default` |
| `--brickory-split-view-details-bg` | `transparent` |
| `--brickory-split-view-details-padding` | `24px` |
| `--brickory-split-view-height` | `100%` |
| `--brickory-split-view-line-color` | `--brickory-color-border-default` |
| `--brickory-split-view-line-hover-color` | `--brickory-color-border-focus` |
| `--brickory-split-view-list-bg` | `transparent` |
| `--brickory-split-view-list-padding` | `0` |
| `--brickory-split-view-radius` | `--brickory-radius-large` |

### Stacked bar

| Variable | If you leave it out |
| --- | --- |
| `--brickory-stacked-bar-gap` | `2px` |
| `--brickory-stacked-bar-height` | `16px` |
| `--brickory-stacked-bar-hint-name-text` | `--brickory-color-text-muted` |
| `--brickory-stacked-bar-names-gap` | `16px` |
| `--brickory-stacked-bar-radius` | `--brickory-radius-full` |
| `--brickory-stacked-bar-small-height` | `8px` |
| `--brickory-stacked-bar-track-bg` | `--brickory-color-bg-track` |

### Stars

| Variable | If you leave it out |
| --- | --- |
| `--brickory-stars-off` | `--brickory-color-border-strong` |
| `--brickory-stars-on` | `--brickory-color-bg-warning` |

### Status

| Variable | If you leave it out |
| --- | --- |
| `--brickory-status-away` | `--brickory-color-bg-warning` |
| `--brickory-status-busy` | `--brickory-color-bg-danger` |
| `--brickory-status-offline` | `--brickory-color-border-strong` |
| `--brickory-status-online` | `--brickory-color-bg-success` |
| `--brickory-status-ring` | `--brickory-color-bg-surface` |

### Steps

| Variable | If you leave it out |
| --- | --- |
| `--brickory-steps-done` | `--brickory-color-bg-brand` |
| `--brickory-steps-now` | `--brickory-color-bg-brand` |

### Strength

| Variable | If you leave it out |
| --- | --- |
| `--brickory-strength-fair` | `--brickory-color-bg-warning` |
| `--brickory-strength-good` | `--brickory-color-bg-success` |
| `--brickory-strength-weak` | `--brickory-color-bg-danger` |

### Switch

| Variable | If you leave it out |
| --- | --- |
| `--brickory-switch-bg` | `--brickory-color-border-strong` |
| `--brickory-switch-height` | `24px` |
| `--brickory-switch-on-bg` | `--brickory-color-bg-brand` |
| `--brickory-switch-on-thumb` | `--brickory-color-text-on-brand` |
| `--brickory-switch-thumb` | `--brickory-white` |
| `--brickory-switch-width` | `40px` |

### Tab bar

| Variable | If you leave it out |
| --- | --- |
| `--brickory-tab-bar-active-text` | `--brickory-color-text-brand` |
| `--brickory-tab-bar-bg` | `--brickory-color-bg-surface` |
| `--brickory-tab-bar-border` | `--brickory-color-border-default` |
| `--brickory-tab-bar-text` | `--brickory-color-text-subtle` |

### Table

| Variable | If you leave it out |
| --- | --- |
| `--brickory-table-bg` | `--brickory-color-bg-surface` |
| `--brickory-table-border` | `--brickory-color-border-default` |
| `--brickory-table-cell-padding` | `12px 16px` |
| `--brickory-table-head-bg` | `--brickory-color-bg-sunken` |
| `--brickory-table-head-padding` | `10px 16px` |
| `--brickory-table-head-text` | `--brickory-color-text-subtle` |
| `--brickory-table-radius` | `--brickory-radius-large` |
| `--brickory-table-row-chosen-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-table-row-hover-bg` | `--brickory-color-bg-hover` |

### Tabs

| Variable | If you leave it out |
| --- | --- |
| `--brickory-tabs-active-text` | `--brickory-color-text-brand` |
| `--brickory-tabs-gap` | `24px` |
| `--brickory-tabs-line` | `--brickory-color-bg-brand` |
| `--brickory-tabs-panel-space` | `20px` |
| `--brickory-tabs-pill-active-bg` | `--brickory-color-bg-raised` |
| `--brickory-tabs-pill-bg` | `--brickory-color-bg-sunken` |
| `--brickory-tabs-pill-border` | `--brickory-color-border-default` |
| `--brickory-tabs-pill-radius` | `10px` |
| `--brickory-tabs-text` | `--brickory-color-text-subtle` |
| `--brickory-tabs-vertical-width` | `200px` |

### Tag

| Variable | If you leave it out |
| --- | --- |
| `--brickory-tag-bg` | `--brickory-color-bg-hover` |
| `--brickory-tag-border` | `transparent` |
| `--brickory-tag-chosen-bg` | `--brickory-color-bg-brand-soft` |
| `--brickory-tag-chosen-text` | `--brickory-color-text-brand` |
| `--brickory-tag-height` | `28px` |
| `--brickory-tag-invalid-bg` | `--brickory-color-bg-danger-soft` |
| `--brickory-tag-invalid-border` | `--brickory-color-border-danger` |
| `--brickory-tag-invalid-text` | `--brickory-color-text-danger` |
| `--brickory-tag-padding` | `0 10px` |
| `--brickory-tag-radius` | `--brickory-radius-full` |
| `--brickory-tag-text` | `--brickory-color-text-default` |

### Tag field

| Variable | If you leave it out |
| --- | --- |
| `--brickory-tag-field-active-note-text` | `--brickory-color-text-muted` |
| `--brickory-tag-field-count-text` | `--brickory-color-text-muted` |
| `--brickory-tag-field-empty-padding` | `10px` |
| `--brickory-tag-field-gap` | `6px 8px` |
| `--brickory-tag-field-input-min-width` | `100px` |
| `--brickory-tag-field-marked-outline` | `--brickory-color-border-focus` |
| `--brickory-tag-field-note-text` | `--brickory-color-text-subtle` |
| `--brickory-tag-field-padding` | `5px 8px` |
| `--brickory-tag-field-picture-zoom` | `.6` |

### Timeline

| Variable | If you leave it out |
| --- | --- |
| `--brickory-timeline-done` | `--brickory-color-bg-brand` |
| `--brickory-timeline-line` | `--brickory-color-border-default` |

### Toast

| Variable | If you leave it out |
| --- | --- |
| `--brickory-toast-bg` | `--brickory-color-bg-inverse` |
| `--brickory-toast-danger-icon-bg` | `--brickory-color-bg-danger` |
| `--brickory-toast-offset` | `24px` |
| `--brickory-toast-padding` | `10px 14px` |
| `--brickory-toast-radius` | `10px` |
| `--brickory-toast-shadow` | `--brickory-shadow-large` |
| `--brickory-toast-success-icon` | `--brickory-color-text-inverse` |
| `--brickory-toast-success-icon-bg` | `--brickory-color-bg-success` |
| `--brickory-toast-text` | `--brickory-color-text-inverse` |
| `--brickory-toast-width` | `440px` |

### Tooltip

| Variable | If you leave it out |
| --- | --- |
| `--brickory-tooltip-bg` | `--brickory-color-bg-inverse` |
| `--brickory-tooltip-padding` | `6px 10px` |
| `--brickory-tooltip-radius` | `--brickory-radius-small` |
| `--brickory-tooltip-text` | `--brickory-color-text-inverse` |
| `--brickory-tooltip-width` | `260px` |

### Top bar

| Variable | If you leave it out |
| --- | --- |
| `--brickory-top-bar-bg` | `--brickory-color-bg-surface` |
| `--brickory-top-bar-border` | `--brickory-color-border-default` |
| `--brickory-top-bar-height` | `64px` |
| `--brickory-top-bar-link` | `--brickory-color-text-muted` |
| `--brickory-top-bar-link-active` | `--brickory-color-text-brand` |
| `--brickory-top-bar-padding` | `0 24px` |
| `--brickory-top-bar-text` | `--brickory-color-text-default` |
