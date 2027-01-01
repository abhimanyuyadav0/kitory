# Brickory for React

React components in plain CSS. Your project can change any of it: one colour everywhere, or a single label inside a single button. You never need `!important`.

- 60+ components, typed with TypeScript
- Four themes (blue, green, brick, ink), light and dark, plus your own
- No other packages needed besides React 18 or newer
- Keyboard and screen reader support built in

## Start

```bash
npm install brickory
```

```tsx
import 'brickory/styles.css';
import './my-styles.css'; // yours comes after
import { BrickoryProvider, Button } from 'brickory';

export default function App() {
  return (
    <BrickoryProvider theme="blue" mode="light">
      <Button onClick={() => alert('Saved')}>Save changes</Button>
    </BrickoryProvider>
  );
}
```

`mode` can be `light`, `dark` or `system`.

### Next.js

Make `app/providers.tsx`:

```tsx
'use client';
import Link from 'next/link';
import { NavLinks, BrickoryProvider, ToastProvider } from 'brickory';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <BrickoryProvider theme="blue" mode="system">
      <NavLinks linkAs={Link}>
        <ToastProvider>{children}</ToastProvider>
      </NavLinks>
    </BrickoryProvider>
  );
}
```

Use it in `app/layout.tsx`, with the Brickory styles above your own:

```tsx
import 'brickory/styles.css';
import './globals.css';
import { Providers } from './providers';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
```

`NavLinks` makes the sidebar, top bar, tab bar and breadcrumb use Next.js links. For one button, write `<Button as={Link} href="/people">` in a file that starts with `'use client'`. Next.js does not allow passing `Link` or a function such as `onClick` from a server component.

### Which CSS file?

| Your project | Import |
| --- | --- |
| Plain CSS, CSS Modules, Sass, Tailwind 3 | `brickory/styles.css` |
| Tailwind 4, or you use `@layer` yourself | `brickory/styles.layer.css` |
| You only want a few components | `brickory/css/tokens.css`, `brickory/css/base.css`, then for example `brickory/css/button.css` |

While you develop, the console tells you if the styles are missing or if a reset has flattened them.

### Font

The design uses Anek Latin. It is not inside the package. Add it with `next/font/google` or `npm install @fontsource-variable/anek-latin`, or use your own:

```css
:root { --brickory-font-family: var(--my-font), sans-serif; }
```

Sizes are in `rem`, so they follow the text size people choose in their browser.

## Change the look

See [OVERRIDES.md](./OVERRIDES.md). The short version:

```css
/* everywhere */
:root, .brickory-root { --brickory-color-bg-brand: #7a1f5c; --brickory-radius-medium: 4px; }

/* all buttons */
:root { --brickory-button-radius: 999px; }

/* any part, as normal CSS */
.brickory-dialog .brickory-overlay__title { text-transform: uppercase; }
```

```tsx
<Button className="my-button" classNames={{ label: 'my-label' }}>Save</Button>
```

## Components

| Group | Names |
| --- | --- |
| Buttons | `Button` `IconButton` |
| Forms | `TextField` `TextArea` `PasswordField` `NumberField` `Select` `SearchSelect` `Checkbox` `Radio` `RadioGroup` `Switch` `CodeInput` `Slider` `FileUpload` `Tag` |
| Dates | `Calendar` `DatePicker` `TimePicker` |
| Planning | `Board` `DragList` `EventCalendar` `ProjectTimeline` |
| Messages | `Badge` `Alert` `ToastProvider` + `useToast` `ProgressBar` `Spinner` `Skeleton` `EmptyState` |
| Windows | `Dialog` `ConfirmDialog` `SidePanel` `BottomSheet` `CommandMenu` `Popover` `Menu` `Tooltip` |
| Navigation | `Sidebar` `NavItem` `NavGroup` `CompanySwitcher` `TopBar` `TabBar` `Tabs` `Breadcrumb` `Pagination` `Steps` `Accordion` |
| People and data | `Avatar` `AvatarGroup` `AvatarUpload` `Person` `StatusDot` `Card` `ChoiceCards` `PriceCard` `NumberCard` `List` `ListItem` `Table` `Timeline` `StarRating` `Divider` |
| Charts | `BarChart` `LineChart` `DonutChart` `HorizontalBarChart` |

`Dialog` is also called a modal. `SidePanel` is also called offcanvas or drawer.

### A few to copy

```tsx
// Dialog
<Dialog open={open} onClose={() => setOpen(false)} title="Ask for leave"
  footer={<Button onClick={send}>Send request</Button>}>
  <DatePicker label="First day" onChange={setDay} />
</Dialog>

// Toast
const toast = useToast();
toast.show('Changes saved', { tone: 'success' });

// Menu
<Menu trigger={<Button kind="secondary">Options</Button>}
  items={[{ label: 'Edit', onPress: edit }, '-', { label: 'Remove', danger: true, onPress: remove }]} />

// Sidebar that becomes a side panel on phones
<Sidebar name="Lotus Foods" look="dark" narrow={narrow} phone={{ open, onClose }}>
  <NavItem href="/" icon={<HomeIcon />} active>Home</NavItem>
</Sidebar>
```

### Planning and comparing

The component tells you what moved. You change your own data. If you do nothing, the item goes back.

```tsx
// Board: cards move between lists. look="rows" puts the lists one above the other.
<Board label="Event plan" columns={[{ id: 'todo', title: 'To do' }, { id: 'doing', title: 'In progress', limit: 3 }]}
  cards={cards} onMove={(move) => setCards(moveCard(cards, move))} />

// DragList: one list that people put in their own order
<DragList label="Approval steps" items={steps} itemId={(s) => s.id} itemName={(s) => s.title}
  isFixed={(s) => s.locked} onReorder={(next) => setSteps(next)} />

// EventCalendar: events on a month. It becomes a list in narrow places, where events open but do not move.
<EventCalendar label="Team calendar" defaultMonth="2027-01"
  events={[{ id: '1', title: 'Training week', start: '2027-01-12', end: '2027-01-14', tone: 'success' }]}
  onEventMove={(event, { start, end }) => save(event.id, start, end)} />

// ProjectTimeline: when work starts and ends
<ProjectTimeline label="Event plan" showScale
  items={[{ id: '1', title: 'Find a place', start: '2027-01-11', end: '2027-02-14', progress: 0.55 }]}
  onItemChange={(item, { start, end }) => save(item.id, start, end)} />

// HorizontalBarChart: named things compared, longest first
<HorizontalBarChart title="Open work by person" rows={[{ name: 'Meera Nair', value: 7 }, { name: 'Dev Patel', value: 6 }]} />
```

In Next.js, these go in a file that starts with `'use client'`, because they take functions.

To move something with the keyboard, focus it, press Space, use the arrow keys, then Space or Enter. Escape cancels. On a project timeline, Left and Right also change the dates at once, and Shift changes only the end date. On a touch screen, press and hold, or start on a handle.

Dates go in and out as `"2027-01-14"` and times as `"09:30"`, so time zones never move them.

Every word a component says by itself, such as "Close" or "Next month", is a prop, so you can translate it.

## Browsers

Made for Chrome and Edge 120, Safari 17, Firefox 125, or newer. The checks in `test` run in Chromium only. Lists and calendars use the browser's top layer, so a parent with `overflow: hidden` cannot cut them off.

## Work on this package

```bash
npm install
npm run build   # makes dist
npm run demo    # makes the demo page and opens it
npm test        # checks it in Chromium (needs Python Playwright)
```

## Licence

MIT. See [THIRD_PARTY.md](./THIRD_PARTY.md) for the icons and font.
