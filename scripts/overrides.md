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

Colour names, each starting with `--kitory-color-`: {{ROLES}}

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

## All {{COUNT}} component variables

{{VARS}}
