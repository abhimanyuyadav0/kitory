import { createContext, useContext, useId, useState, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from 'react';
import { Icon, cx, moveFocus, parts, useControlled, useProps, type AsProp, type PartProps } from './lib.js';
import { IconButton } from './forms.js';
import { SidePanel } from './overlays.js';

/** Set `linkAs` once to use your router's link everywhere: `<NavLinks linkAs={Link}>`. */
const LinkContext = createContext<ElementType>('a');
export const NavLinks = ({ linkAs, children }: { linkAs: ElementType; children: ReactNode }) => <LinkContext.Provider value={linkAs}>{children}</LinkContext.Provider>;

/* ---------- Tabs ---------- */
export interface TabItem { id: string; label: ReactNode; icon?: ReactNode; count?: ReactNode; disabled?: boolean; content?: ReactNode }
export interface TabsProps extends PartProps<'list' | 'tab' | 'icon' | 'count' | 'panel'> {
  items: TabItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  look?: 'line' | 'pills' | 'vertical';
  'aria-label'?: string;
  className?: string;
  style?: CSSProperties;
}
export function Tabs(props: TabsProps) {
  const { items, value, defaultValue, onChange, look = 'line', className, style, classNames, styles, ...rest } = useProps('Tabs', props);
  const id = useId();
  const [v, setV] = useControlled(value, defaultValue ?? items[0]?.id ?? '', onChange);
  const s = parts('brickory-tabs', { classNames, styles });
  const now = items.find((t) => t.id === v);
  return (
    <div className={cx('brickory-tabs', className)} style={style} data-look={look}>
      <div {...s('list')} role="tablist" aria-label={rest['aria-label']} aria-orientation={look === 'vertical' ? 'vertical' : 'horizontal'}
        onKeyDown={(e) => { const el = moveFocus(e, '[role=tab]:not(:disabled)', look === 'vertical' ? 'y' : 'x'); if (el) setV(el.dataset.id!); }}>
        {items.map((t) => (
          <button key={t.id} type="button" role="tab" {...s('tab')} data-id={t.id} id={`${id}-${t.id}`} aria-selected={t.id === v} aria-controls={t.content != null ? `${id}-panel` : undefined} tabIndex={t.id === v ? 0 : -1} disabled={t.disabled} onClick={() => setV(t.id)}>
            {t.icon != null && <span {...s('icon')}>{t.icon}</span>}
            <span>{t.label}</span>
            {t.count != null && <span {...s('count', 'brickory-count')}>{t.count}</span>}
          </button>
        ))}
      </div>
      {now?.content != null && <div {...s('panel')} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${v}`} tabIndex={0}>{now.content}</div>}
    </div>
  );
}

/* ---------- Sidebar ---------- */
const SidebarContext = createContext<{ narrow: boolean; onPress?: () => void }>({ narrow: false });
export interface NavItemProps extends Omit<HTMLAttributes<HTMLElement>, 'title'>, PartProps<'icon' | 'label' | 'count'>, AsProp {
  icon?: ReactNode;
  href?: string;
  active?: boolean;
  count?: ReactNode;
  children: ReactNode;
}
export function NavItem(props: NavItemProps) {
  const { icon, href, active, count, as, className, children, classNames, styles, onClick, ...rest } = useProps('NavItem', props);
  const link = useContext(LinkContext);
  const bar = useContext(SidebarContext);
  const s = parts('brickory-nav-item', { classNames, styles });
  const El: ElementType = as ?? (href ? link : 'button');
  return (
    <El {...(href ? { href } : El === 'button' ? { type: 'button' } : {})} className={cx('brickory-nav-item', className)} data-active={active || undefined} aria-current={active ? 'page' : undefined} title={bar.narrow && typeof children === 'string' ? children : undefined}
      onClick={(e: any) => { onClick?.(e); bar.onPress?.(); }} {...rest}>
      {icon != null && <span {...s('icon')}>{icon}</span>}
      <span {...s('label')}>{children}</span>
      {count != null && <span {...s('count', 'brickory-count')}>{count}</span>}
    </El>
  );
}
export interface NavGroupProps extends PartProps<'row' | 'items'> {
  icon?: ReactNode;
  label: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}
export function NavGroup(props: NavGroupProps) {
  const { icon, label, open: o, defaultOpen = false, onOpenChange, children, className, style, classNames, styles } = useProps('NavGroup', props);
  const [open, setOpen] = useControlled(o, defaultOpen, onOpenChange);
  const id = useId();
  const s = parts('brickory-nav-group', { classNames, styles });
  return (
    <div className={cx('brickory-nav-group', className)} style={style} data-open={open || undefined}>
      <button type="button" {...s('row', 'brickory-nav-item')} aria-expanded={open} aria-controls={id} title={typeof label === 'string' ? label : undefined} onClick={() => setOpen(!open)}>
        {icon != null && <span className="brickory-nav-item__icon">{icon}</span>}
        <span className="brickory-nav-item__label">{label}</span>
        <Icon name="chevron-down" size={16} className="brickory-nav-group__arrow" />
      </button>
      {open && <div id={id} {...s('items')}>{children}</div>}
    </div>
  );
}
export interface SidebarProps extends Omit<HTMLAttributes<HTMLElement>, 'children'>, PartProps<'brand' | 'logo' | 'name' | 'top' | 'pages' | 'bottom' | 'person'> {
  logo?: ReactNode;
  name?: ReactNode;
  /** Between the name and the pages, for a company switcher or a search box. */
  top?: ReactNode;
  children: ReactNode;
  /** Under the pages, such as Settings. */
  bottom?: ReactNode;
  /** The signed-in person, at the very bottom. */
  person?: ReactNode;
  /** Shows icons only. */
  narrow?: boolean;
  /** `dark` stays dark on a light page. */
  look?: 'page' | 'dark';
  /** Below 768px the sidebar hides, and opens as a side panel instead. */
  phone?: { open: boolean; onClose: () => void; closeLabel?: string };
}
export function Sidebar(props: SidebarProps) {
  const { logo, name, top, children, bottom, person, narrow = false, look = 'page', phone, className, style, classNames, styles, ...rest } = useProps('Sidebar', props);
  const s = parts('brickory-sidebar', { classNames, styles });
  const inside = (small: boolean) => (
    <SidebarContext.Provider value={{ narrow: small, onPress: phone?.open ? phone.onClose : undefined }}>
      {(logo != null || name != null) && <div {...s('brand')}>{logo != null && <span {...s('logo')}>{logo}</span>}{name != null && <span {...s('name')}>{name}</span>}</div>}
      {top != null && <div {...s('top')}>{top}</div>}
      <div {...s('pages')}>{children}</div>
      {bottom != null && <div {...s('bottom')}>{bottom}</div>}
      {person != null && <div {...s('person')}>{person}</div>}
    </SidebarContext.Provider>
  );
  const dark = look === 'dark' ? 'dark' : undefined;
  return (
    <>
      <nav className={cx('brickory-sidebar', className)} style={style} data-narrow={narrow || undefined} data-look={look} data-brickory-mode={dark} data-hides-on-phone={phone ? true : undefined} {...rest}>{inside(narrow)}</nav>
      {phone && (
        <SidePanel side="left" size="small" open={phone.open} onClose={phone.onClose} closeLabel={phone.closeLabel} aria-label={typeof name === 'string' ? name : 'Menu'} className="brickory-sidebar-panel">
          <nav className={cx('brickory-sidebar', className)} style={style} data-look={look} data-brickory-mode={dark}>{inside(false)}</nav>
        </SidePanel>
      )}
    </>
  );
}

/* ---------- Top bar, tab bar ---------- */
export interface TopBarProps extends HTMLAttributes<HTMLElement>, PartProps<'brand' | 'logo' | 'name' | 'links' | 'actions'> {
  logo?: ReactNode;
  name?: ReactNode;
  links?: { label: ReactNode; href?: string; active?: boolean; onPress?: () => void }[];
  /** Right side: search, bell, avatar. */
  actions?: ReactNode;
  look?: 'page' | 'dark';
  onMenu?: () => void;
  menuLabel?: string;
  sticky?: boolean;
}
export function TopBar(props: TopBarProps) {
  const { logo, name, links, actions, look = 'page', onMenu, menuLabel = 'Open menu', sticky, className, children, classNames, styles, ...rest } = useProps('TopBar', props);
  const L = useContext(LinkContext);
  const s = parts('brickory-top-bar', { classNames, styles });
  return (
    <header className={cx('brickory-top-bar', className)} data-look={look} data-brickory-mode={look === 'dark' ? 'dark' : undefined} data-sticky={sticky || undefined} {...rest}>
      <div className="brickory-top-bar__row">
        {onMenu && <IconButton className="brickory-top-bar__menu" label={menuLabel} onClick={onMenu}><Icon name="menu" /></IconButton>}
        {(logo != null || name != null) && <div {...s('brand')}>{logo != null && <span {...s('logo')}>{logo}</span>}{name != null && <span {...s('name')}>{name}</span>}</div>}
        {links && <nav {...s('links')}>{links.map((l, i) => { const El: ElementType = l.href ? L : 'button'; return <El key={i} {...(l.href ? { href: l.href } : { type: 'button' })} className="brickory-top-bar__link" aria-current={l.active ? 'page' : undefined} onClick={l.onPress}>{l.label}</El>; })}</nav>}
        {actions != null && <div {...s('actions')}>{actions}</div>}
      </div>
      {children}
    </header>
  );
}
export interface TabBarProps extends PartProps<'item' | 'label'> {
  items: { id: string; label: ReactNode; icon: ReactNode; href?: string; count?: ReactNode }[];
  value: string;
  onChange?: (id: string) => void;
  /** Sticks to the bottom of the window. */
  fixed?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function TabBar(props: TabBarProps) {
  const { items, value, onChange, fixed, className, style, classNames, styles } = useProps('TabBar', props);
  const L = useContext(LinkContext);
  const s = parts('brickory-tab-bar', { classNames, styles });
  return (
    <nav className={cx('brickory-tab-bar', className)} style={style} data-fixed={fixed || undefined}>
      {items.map((t) => { const El: ElementType = t.href ? L : 'button'; return <El key={t.id} {...(t.href ? { href: t.href } : { type: 'button' })} {...s('item')} aria-current={t.id === value ? 'page' : undefined} onClick={() => onChange?.(t.id)}>{t.icon}<span {...s('label')}>{t.label}</span>{t.count != null && <span className="brickory-count">{t.count}</span>}</El>; })}
    </nav>
  );
}

/* ---------- Breadcrumb, pagination, steps ---------- */
export interface BreadcrumbProps { items: { label: ReactNode; href?: string; onPress?: () => void }[]; label?: string; className?: string; style?: CSSProperties }
export function Breadcrumb(props: BreadcrumbProps) {
  const { items, label = 'Where you are', className, style } = useProps('Breadcrumb', props);
  const L = useContext(LinkContext);
  return (
    <nav className={cx('brickory-breadcrumb', className)} style={style} aria-label={label}>
      <ol>{items.map((b, i) => { const last = i === items.length - 1; const El: ElementType = b.href ? L : 'button'; return <li key={i}>{last ? <span aria-current="page">{b.label}</span> : <El {...(b.href ? { href: b.href } : { type: 'button' })} onClick={b.onPress}>{b.label}</El>}{!last && <Icon name="chevron-right" size={16} />}</li>; })}</ol>
    </nav>
  );
}
export interface PaginationProps {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  look?: 'numbers' | 'short';
  previousLabel?: string;
  nextLabel?: string;
  text?: (page: number, pages: number) => ReactNode;
  className?: string;
  style?: CSSProperties;
}
export function Pagination(props: PaginationProps) {
  const { page, pages, onChange, look = 'numbers', previousLabel = 'Previous page', nextLabel = 'Next page', text = (a: number, b: number) => `Page ${a} of ${b}`, className, style } = useProps('Pagination', props);
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1 || (page <= 3 && n <= 4) || (page >= pages - 2 && n >= pages - 3));
  const k = look === 'short' ? 'secondary' : 'quiet';
  return (
    <nav className={cx('brickory-pagination', className)} style={style} data-look={look} aria-label={typeof text(page, pages) === 'string' ? (text(page, pages) as string) : 'Pages'}>
      <IconButton kind={k} label={previousLabel} disabled={page <= 1} onClick={() => onChange(page - 1)}><Icon name="chevron-left" /></IconButton>
      {look === 'short' ? <span className="brickory-pagination__text">{text(page, pages)}</span> : near.map((n, i) => (
        <span key={n} className="brickory-pagination__group">
          {i > 0 && n - near[i - 1] > 1 && <span className="brickory-pagination__gap" aria-hidden>…</span>}
          <button type="button" className="brickory-pagination__page" aria-current={n === page ? 'page' : undefined} onClick={() => onChange(n)}>{n}</button>
        </span>
      ))}
      <IconButton kind={k} label={nextLabel} disabled={page >= pages} onClick={() => onChange(page + 1)}><Icon name="chevron-right" /></IconButton>
    </nav>
  );
}
export interface StepsProps { steps: ReactNode[]; current: number; className?: string; style?: CSSProperties }
export function Steps(props: StepsProps) {
  const { steps, current, className, style } = useProps('Steps', props);
  return (
    <ol className={cx('brickory-steps', className)} style={style}>
      {steps.map((t, i) => <li key={i} className="brickory-steps__step" data-state={i < current ? 'done' : i === current ? 'now' : 'next'} aria-current={i === current ? 'step' : undefined}><span className="brickory-steps__mark">{i < current ? <Icon name="check" size={16} /> : i + 1}</span>{t}</li>)}
    </ol>
  );
}

/* ---------- Accordion ---------- */
export interface AccordionProps extends PartProps<'item' | 'question' | 'answer'> {
  items: { id: string; title: ReactNode; content: ReactNode }[];
  /** Lets more than one stay open. */
  multiple?: boolean;
  defaultOpen?: string[];
  className?: string;
  style?: CSSProperties;
}
export function Accordion(props: AccordionProps) {
  const { items, multiple, defaultOpen = [], className, style, classNames, styles } = useProps('Accordion', props);
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const s = parts('brickory-accordion', { classNames, styles });
  return (
    <div className={cx('brickory-accordion', className)} style={style}>
      {items.map((a) => {
        const on = open.includes(a.id);
        return (
          <div key={a.id} {...s('item')} data-open={on || undefined}>
            <button type="button" {...s('question')} aria-expanded={on} aria-controls={id + a.id} onClick={() => setOpen(on ? open.filter((x) => x !== a.id) : multiple ? [...open, a.id] : [a.id])}><span>{a.title}</span><Icon name="chevron-down" /></button>
            {on && <div {...s('answer')} id={id + a.id}>{a.content}</div>}
          </div>
        );
      })}
    </div>
  );
}
