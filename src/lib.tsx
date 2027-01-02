import {
  createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type ElementType, type ReactNode, type RefObject,
} from 'react';

/* ---------- small helpers ---------- */
export type ClassValue = string | false | null | undefined;
/** Joins class names and skips empty ones. */
export const cx = (...c: ClassValue[]) => c.filter(Boolean).join(' ');

/** Every component lets you add a class or style to each of its inner parts. */
export interface PartProps<P extends string> {
  /** Your own class for each inner part, for example `{ label: 'my-label' }`. */
  classNames?: Partial<Record<P, string>>;
  /** Your own inline style for each inner part. CSS variables work too. */
  styles?: Partial<Record<P, CSSProperties>>;
}
export type AsProp = {
  /** Render as another element or component, such as Next.js `Link`. */
  as?: ElementType;
};

/** Returns class and style for an inner part: `brickory-button__label` plus yours. */
export function parts<P extends string>(base: string, p: PartProps<P>) {
  return (name: P, extra?: ClassValue) => ({
    className: cx(`${base}__${name}`, extra, p.classNames?.[name]),
    style: p.styles?.[name],
  });
}

export function useControlled<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(initial);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const set = useCallback(
    (v: T) => {
      if (!controlled) setInner(v);
      onChange?.(v);
    },
    [controlled, onChange],
  );
  return [current, set] as const;
}

export function useFieldId(id?: string) {
  const auto = useId();
  return id ?? auto;
}

/** Calls `fn` when someone presses outside the given elements, or presses Escape. */
export function useDismiss(open: boolean, refs: RefObject<HTMLElement | null>[], fn: () => void) {
  const saved = useRef(fn);
  saved.current = fn;
  useEffect(() => {
    if (!open) return;
    const press = (e: PointerEvent) => {
      if (!refs.some((r) => r.current?.contains(e.target as Node))) saved.current();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        saved.current();
      }
    };
    document.addEventListener('pointerdown', press, true);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('keydown', key, true);
    };
    // refs are stable objects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}

const useBrowserEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
type Side = 'top' | 'bottom' | 'right';
/**
 * Puts a popup in the browser's top layer, so no parent with `overflow: hidden` can cut it off,
 * and keeps it beside its anchor. It flips when there is no room.
 */
export function usePlacement(open: boolean, anchor: RefObject<HTMLElement | null>, popup: RefObject<HTMLElement | null>, want: { side?: Side; align?: 'start' | 'end' | 'center' } = {}) {
  const [place, setPlace] = useState<{ side: Side; align: 'start' | 'end' | 'center' }>({ side: want.side ?? 'bottom', align: want.align ?? 'start' });
  const { side: wantSide = 'bottom', align: wantAlign = 'start' } = want;
  useBrowserEffect(() => {
    const a = anchor.current;
    const p = popup.current;
    if (!open || !a || !p) return;
    if (p.showPopover) {
      p.setAttribute('popover', 'manual');
      if (!p.matches(':popover-open')) p.showPopover();
    }
    const put = () => {
      const r = a.getBoundingClientRect();
      p.style.setProperty('--_anchor-width', r.width + 'px');
      const w = p.offsetWidth;
      const h = p.offsetHeight;
      const gap = parseFloat(getComputedStyle(p).getPropertyValue('--brickory-popup-gap')) || 4;
      const W = document.documentElement.clientWidth;
      const H = window.innerHeight;
      let side = wantSide;
      if (side === 'bottom' && r.bottom + gap + h > H - 8 && r.top - gap - h > 8) side = 'top';
      else if (side === 'top' && r.top - gap - h < 8) side = 'bottom';
      else if (side === 'right' && r.right + gap + w > W - 8) side = 'top';
      let align = wantAlign;
      if (align === 'start' && r.left + w > W - 8 && r.right - w > 8) align = 'end';
      else if (align === 'end' && r.right - w < 8) align = 'start';
      const x = side === 'right' ? r.right + gap : align === 'start' ? r.left : align === 'end' ? r.right - w : r.left + (r.width - w) / 2;
      const y = side === 'right' ? r.top + (r.height - h) / 2 : side === 'bottom' ? r.bottom + gap : r.top - gap - h;
      p.style.left = Math.max(8, Math.min(x, W - w - 8)) + 'px';
      p.style.top = Math.max(8, Math.min(y, H - h - 8)) + 'px';
      setPlace((o) => (o.side === side && o.align === align ? o : { side, align }));
    };
    put();
    const watch = new ResizeObserver(put);
    watch.observe(p);
    watch.observe(a);
    window.addEventListener('scroll', put, true);
    window.addEventListener('resize', put);
    return () => {
      watch.disconnect();
      window.removeEventListener('scroll', put, true);
      window.removeEventListener('resize', put);
    };
  }, [open, anchor, popup, wantSide, wantAlign]);
  return place;
}

/** Arrow keys, Home and End move focus between matching items inside a container. */
export function moveFocus(e: React.KeyboardEvent, selector: string, axis: 'x' | 'y' | 'both' = 'y') {
  const next = axis === 'x' ? ['ArrowRight'] : axis === 'y' ? ['ArrowDown'] : ['ArrowDown', 'ArrowRight'];
  const prev = axis === 'x' ? ['ArrowLeft'] : axis === 'y' ? ['ArrowUp'] : ['ArrowUp', 'ArrowLeft'];
  if (![...next, ...prev, 'Home', 'End'].includes(e.key)) return null;
  const all = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(selector));
  if (!all.length) return null;
  e.preventDefault();
  const i = all.indexOf(document.activeElement as HTMLElement);
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : next.includes(e.key) ? (i + 1) % all.length : (i - 1 + all.length) % all.length;
  all[to].focus();
  return all[to];
}

/** Set by `List`, so a part inside it can be a list line of its own. */
export const InList = createContext(false);

declare module 'react' {
  interface CSSProperties {
    /** Brickory variables are allowed in any `style`. */
    [brickory: `--brickory-${string}`]: string | number | undefined;
  }
}

/* ---------- provider ---------- */
/** Your own default props, by component name. */
export interface BrickoryDefaults {
  Accordion?: Partial<import('./navigation.js').AccordionProps>;
  Alert?: Partial<import('./feedback.js').AlertProps>;
  Avatar?: Partial<import('./data.js').AvatarProps>;
  AvatarGroup?: Partial<import('./data.js').AvatarGroupProps>;
  AvatarUpload?: Partial<import('./data.js').AvatarUploadProps>;
  Badge?: Partial<import('./feedback.js').BadgeProps>;
  BarChart?: Partial<import('./charts.js').XYChartProps>;
  Board?: Partial<import('./board.js').BoardProps<any>>;
  BottomSheet?: Partial<import('./overlays.js').OverlayProps>;
  Breadcrumb?: Partial<import('./navigation.js').BreadcrumbProps>;
  Button?: Partial<import('./forms.js').ButtonProps>;
  Calendar?: Partial<import('./dates.js').CalendarProps>;
  Card?: Partial<import('./data.js').CardProps>;
  Checkbox?: Partial<import('./forms.js').CheckboxProps>;
  ChoiceCards?: Partial<import('./data.js').ChoiceCardsProps>;
  CodeInput?: Partial<import('./forms.js').CodeInputProps>;
  CommandMenu?: Partial<import('./overlays.js').CommandMenuProps>;
  CompanySwitcher?: Partial<import('./data.js').CompanySwitcherProps>;
  ConfirmDialog?: Partial<import('./overlays.js').ConfirmDialogProps>;
  DatePicker?: Partial<import('./dates.js').DatePickerProps>;
  Dialog?: Partial<import('./overlays.js').DialogProps>;
  DonutChart?: Partial<import('./charts.js').DonutChartProps>;
  DragList?: Partial<import('./drag-list.js').DragListProps<any>>;
  EmptyState?: Partial<import('./feedback.js').EmptyStateProps>;
  EventCalendar?: Partial<import('./event-calendar.js').EventCalendarProps<any>>;
  FileItem?: Partial<import('./file-item.js').FileItemProps>;
  FileUpload?: Partial<import('./forms.js').FileUploadProps>;
  HorizontalBarChart?: Partial<import('./charts.js').HorizontalBarChartProps>;
  IconButton?: Partial<import('./forms.js').IconButtonProps>;
  LineChart?: Partial<import('./charts.js').XYChartProps>;
  ListItem?: Partial<import('./data.js').ListItemProps>;
  Menu?: Partial<import('./overlays.js').MenuProps>;
  NavGroup?: Partial<import('./navigation.js').NavGroupProps>;
  NavItem?: Partial<import('./navigation.js').NavItemProps>;
  NumberCard?: Partial<import('./data.js').NumberCardProps>;
  NumberField?: Partial<import('./forms.js').NumberFieldProps>;
  Pagination?: Partial<import('./navigation.js').PaginationProps>;
  PasswordField?: Partial<import('./forms.js').PasswordFieldProps>;
  Person?: Partial<import('./data.js').PersonProps>;
  Popover?: Partial<import('./overlays.js').PopoverProps>;
  PriceCard?: Partial<import('./data.js').PriceCardProps>;
  ProgressBar?: Partial<import('./feedback.js').ProgressBarProps>;
  ProjectTimeline?: Partial<import('./project-timeline.js').ProjectTimelineProps<any>>;
  Radio?: Partial<import('./forms.js').RadioProps>;
  RadioGroup?: Partial<import('./forms.js').RadioGroupProps>;
  SearchSelect?: Partial<import('./forms.js').SearchSelectProps>;
  Select?: Partial<import('./forms.js').SelectProps>;
  SidePanel?: Partial<import('./overlays.js').SidePanelProps>;
  Sidebar?: Partial<import('./navigation.js').SidebarProps>;
  Skeleton?: Partial<import('./feedback.js').SkeletonProps>;
  Slider?: Partial<import('./forms.js').SliderProps>;
  Spinner?: Partial<import('./feedback.js').SpinnerProps>;
  StackedBar?: Partial<import('./stacked-bar.js').StackedBarProps<any>>;
  StarRating?: Partial<import('./data.js').StarRatingProps>;
  SmallChart?: Partial<import('./small-chart.js').SmallChartProps>;
  SplitView?: Partial<import('./split-view.js').SplitViewProps>;
  Steps?: Partial<import('./navigation.js').StepsProps>;
  Switch?: Partial<import('./forms.js').SwitchProps>;
  TabBar?: Partial<import('./navigation.js').TabBarProps>;
  Table?: Partial<import('./data.js').TableProps<any>>;
  Tabs?: Partial<import('./navigation.js').TabsProps>;
  Tag?: Partial<import('./forms.js').TagProps>;
  TagField?: Partial<import('./tag-field.js').TagFieldProps>;
  TextArea?: Partial<import('./forms.js').TextAreaProps>;
  TextField?: Partial<import('./forms.js').TextFieldProps>;
  TimePicker?: Partial<import('./dates.js').TimePickerProps>;
  Timeline?: Partial<import('./data.js').TimelineProps>;
  ToastProvider?: Partial<import('./feedback.js').ToastProviderProps>;
  Tooltip?: Partial<import('./overlays.js').TooltipProps>;
  TopBar?: Partial<import('./navigation.js').TopBarProps>;
}

export type Theme = 'blue' | 'green' | 'brick' | 'ink' | (string & {});
export type Mode = 'light' | 'dark' | 'system';
type AnyProps = Record<string, unknown>;

interface Context {
  /** Default props for every component, for example `{ Button: { size: 'small' } }`. */
  defaults: BrickoryDefaults;
  icons: Partial<Record<IconName, ReactNode>>;
  mode?: Mode;
}
const BrickoryContext = createContext<Context>({ defaults: {}, icons: {} });

export interface BrickoryProviderProps {
  children: ReactNode;
  /** A built-in theme, or the name of your own: `[data-brickory-theme="mine"] { --brickory-brand-600: … }`. */
  theme?: Theme;
  mode?: Mode;
  /** Default props by component name. A prop set on the component itself still wins. */
  defaults?: Context['defaults'];
  /** Replace any built-in icon with your own. */
  icons?: Context['icons'];
  /** Change any token for this part of the page: `{ 'color-bg-brand': '#7a1f5c', 'radius-medium': '2px' }`. */
  tokens?: Record<string, string | number>;
  className?: string;
  style?: CSSProperties;
}
declare const process: { env: { NODE_ENV?: string } } | undefined;
let checked = false;
/** While you develop: says so in the console when the styles are missing or a reset flattens them. */
function checkStyles(root: HTMLElement) {
  if (checked || typeof process === 'undefined' || process.env.NODE_ENV === 'production') return;
  checked = true;
  const css = getComputedStyle(root);
  if (!css.getPropertyValue('--brickory-text-body')) return console.warn('Brickory: no styles found. Add: import "brickory/styles.css"');
  const b = document.createElement('button');
  b.className = 'brickory-button';
  b.style.cssText = 'position:absolute;visibility:hidden';
  root.appendChild(b);
  if (getComputedStyle(b).paddingLeft === '0px' && !css.getPropertyValue('--brickory-button-padding'))
    console.warn('Brickory: a reset in your project removes the padding of components. Import "brickory/styles.css" instead of "brickory/styles.layer.css", or put your reset in a layer: @layer reset { … }');
  b.remove();
}

/** Sets the theme and mode for everything inside it. You can put one inside another. */
export function BrickoryProvider({ children, theme, mode, defaults, icons, tokens, className, style }: BrickoryProviderProps) {
  const parent = useContext(BrickoryContext);
  const value = useMemo(() => {
    const merged = { ...parent.defaults } as Record<string, AnyProps>;
    for (const [k, v] of Object.entries(defaults ?? {})) merged[k] = mergeProps(merged[k] ?? {}, v ?? {});
    return { defaults: merged as BrickoryDefaults, icons: { ...parent.icons, ...icons }, mode: mode ?? parent.mode };
  }, [parent, defaults, icons, mode]);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { if (root.current) checkStyles(root.current); }, []);
  const vars: Record<string, string | number> = {};
  for (const k in tokens) vars['--brickory-' + k] = tokens[k];
  return (
    <BrickoryContext.Provider value={value}>
      <div ref={root} className={cx('brickory-root', className)} style={{ ...vars, ...style } as CSSProperties} data-brickory-theme={theme} data-brickory-mode={mode ?? (theme ? parent.mode : undefined)}>
        {children}
      </div>
    </BrickoryContext.Provider>
  );
}

function mergeProps(base: AnyProps, own: AnyProps): AnyProps {
  const out: AnyProps = { ...base };
  for (const k in own) if (own[k] !== undefined) out[k] = own[k];
  if (base.className || own.className) out.className = cx(base.className as string, own.className as string);
  if (base.style || own.style) out.style = { ...(base.style as object), ...(own.style as object) };
  if (base.classNames && own.classNames) {
    const a = base.classNames as Record<string, string>;
    const b = own.classNames as Record<string, string>;
    const c: Record<string, string> = { ...a };
    for (const k in b) c[k] = cx(a[k], b[k]);
    out.classNames = c;
  }
  if (base.styles && own.styles) out.styles = { ...(base.styles as object), ...(own.styles as object) };
  return out;
}
/** Adds the project's default props from `BrickoryProvider`. */
export function useProps<T extends object>(name: keyof BrickoryDefaults, props: T): NoInfer<T> {
  const { defaults } = useContext(BrickoryContext);
  return defaults[name] ? (mergeProps(defaults[name] as AnyProps, props as AnyProps) as NoInfer<T>) : (props as NoInfer<T>);
}

/* ---------- icons (Lucide, ISC licence) ---------- */
const P: Record<string, string[]> = {
  check: ['M20 6 9 17l-5-5'],
  minus: ['M5 12h14'],
  plus: ['M5 12h14', 'M12 5v14'],
  x: ['M18 6 6 18', 'm6 6 12 12'],
  'chevron-down': ['m6 9 6 6 6-6'],
  'chevron-up': ['m18 15-6-6-6 6'],
  'chevron-left': ['m15 18-6-6 6-6'],
  'chevron-right': ['m9 18 6-6-6-6'],
  'chevrons-up-down': ['m7 15 5 5 5-5', 'm7 9 5-5 5 5'],
  'arrow-right': ['M5 12h14', 'm12 5 7 7-7 7'],
  search: ['m21 21-4.34-4.34', 'M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z'],
  menu: ['M4 5h16', 'M4 12h16', 'M4 19h16'],
  user: ['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2', 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'],
  calendar: ['M8 2v3', 'M16 2v3', 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M3 9h18'],
  clock: ['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z', 'M12 6v6l4 2'],
  eye: ['M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0', 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
  'eye-off': ['M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49', 'M14.084 14.158a3 3 0 0 1-4.242-4.242', 'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143', 'm2 2 20 20'],
  info: ['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z', 'M12 16v-4', 'M12 8h.01'],
  'circle-check': ['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z', 'm16 9-5.5 5.5L8 12'],
  'circle-alert': ['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z', 'M12 8v4', 'M12 16h.01'],
  'triangle-alert': ['m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3', 'M12 9v4', 'M12 17h.01'],
  upload: ['M12 3v12', 'm17 8-5-5-5 5', 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'],
  pencil: ['M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z', 'm15 5 4 4'],
  folder: ['M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z'],
  lock: ['M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M7 11V7a5 5 0 0 1 10 0v4'],
  'wifi-off': ['M12 20h.01', 'M8.5 16.429a5 5 0 0 1 7 0', 'M5 12.859a10 10 0 0 1 5.17-2.69', 'M19 12.859a10 10 0 0 0-2.007-1.523', 'M2 8.82a15 15 0 0 1 4.177-2.643', 'M22 8.82a15 15 0 0 0-11.288-3.764', 'm2 2 20 20'],
  'grip-vertical': ['M10 5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M10 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M10 19a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M16 5a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M16 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0z', 'M16 19a1 1 0 1 1-2 0 1 1 0 0 1 2 0z'],
  file: ['M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z', 'M14 2v5a1 1 0 0 0 1 1h5'],
  'file-text': ['M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.706.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z', 'M14 2v5a1 1 0 0 0 1 1h5', 'M10 9H8', 'M16 13H8', 'M16 17H8'],
  image: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M11 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0z', 'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21'],
  download: ['M12 15V3', 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm7 10 5 5 5-5'],
  'refresh-cw': ['M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8', 'M21 3v5h-5', 'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16', 'M8 16H3v5'],
  star: ['M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z'],
};
export type IconName =
  | 'check' | 'minus' | 'plus' | 'x' | 'chevron-down' | 'chevron-up' | 'chevron-left' | 'chevron-right' | 'chevrons-up-down'
  | 'arrow-right' | 'search' | 'menu' | 'user' | 'calendar' | 'clock' | 'eye' | 'eye-off' | 'info' | 'circle-check'
  | 'circle-alert' | 'triangle-alert' | 'upload' | 'pencil' | 'folder' | 'lock' | 'wifi-off' | 'star' | 'grip-vertical'
  | 'file' | 'file-text' | 'image' | 'download' | 'refresh-cw';

export interface IconProps {
  name: IconName;
  size?: number | string;
  className?: string;
  style?: CSSProperties;
  /** A spoken name. Leave it out when text beside the icon already says it. */
  label?: string;
}
export function Icon({ name, size, className, style, label }: IconProps) {
  const custom = useContext(BrickoryContext).icons[name];
  const s = size !== undefined ? ({ '--brickory-icon-size': typeof size === 'number' ? size + 'px' : size, ...style } as CSSProperties) : style;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  if (custom) return <span className={cx('brickory-icon', className)} style={s} data-icon={name} {...a11y}>{custom}</span>;
  return (
    <svg className={cx('brickory-icon', className)} style={s} data-icon={name} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...a11y}>
      {P[name].map((d) => <path key={d} d={d} />)}
    </svg>
  );
}

/** First letters of a name: "Meera Nair" becomes "MN". */
export const initials = (name: string) => {
  const w = name.trim().split(/\s+/);
  return ((w[0]?.[0] ?? '') + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
};
