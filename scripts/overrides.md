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

Colour names, each starting with `--brickory-color-`: {{ROLES}}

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

## All {{COUNT}} component variables

{{VARS}}
