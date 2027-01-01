import {
  cloneElement, isValidElement, useEffect, useId, useRef, useState,
  type CSSProperties, type HTMLAttributes, type ReactElement, type ReactNode, type RefObject,
} from 'react';
import { Icon, cx, moveFocus, parts, useControlled, useDismiss, usePlacement, useProps, type PartProps } from './lib.js';
import { Button, IconButton, type ButtonKind } from './forms.js';

/* ---------- Dialog, side panel, bottom sheet: one base on the browser's own <dialog> ---------- */
type OverlayPart = 'panel' | 'header' | 'title' | 'message' | 'body' | 'footer' | 'close';
export interface OverlayProps extends PartProps<OverlayPart> {
  open: boolean;
  /** Called for the X, Escape and a press on the background. */
  onClose: () => void;
  title?: ReactNode;
  message?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** Set to false when people must choose a button. */
  dismissable?: boolean;
  hideClose?: boolean;
  closeLabel?: string;
  /** What to focus when it opens. */
  initialFocus?: RefObject<HTMLElement | null>;
  'aria-label'?: string;
  className?: string;
  style?: CSSProperties;
}
let locks = 0;
function Overlay({ base, data, handle, ...p }: OverlayProps & { base: string; data?: Record<string, string | undefined>; handle?: boolean }) {
  const { open, onClose, title, message, children, footer, dismissable = true, hideClose, closeLabel = 'Close', initialFocus, className, style, classNames, styles } = p;
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [shown, setShown] = useState(open);
  const s = parts<OverlayPart>('brickory-overlay', { classNames, styles });
  if (open && !shown) setShown(true);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      (initialFocus?.current ?? d.querySelector<HTMLElement>('[autofocus]'))?.focus();
    }
    if (!open && d.open) {
      d.dataset.closing = '';
      const end = () => { delete d.dataset.closing; d.close(); setShown(false); };
      const ms = parseFloat(getComputedStyle(d.firstElementChild!).animationDuration) * 1000 || 0;
      const t = setTimeout(end, ms);
      return () => { clearTimeout(t); delete d.dataset.closing; };
    }
  }, [open, shown, initialFocus]);
  useEffect(() => {
    if (!shown) return;
    const b = document.documentElement;
    if (!locks++) b.classList.add('brickory-no-scroll');
    return () => { if (!--locks) b.classList.remove('brickory-no-scroll'); };
  }, [shown]);
  if (!shown) return null;
  return (
    <dialog ref={ref} className={cx('brickory-overlay', base, className)} style={style} {...data}
      aria-label={p['aria-label']} aria-labelledby={title != null ? id + '-t' : undefined} aria-describedby={message != null ? id + '-m' : undefined}
      onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); if (dismissable) onClose(); }}
      onPointerDown={(e) => { if (dismissable && e.target === e.currentTarget) onClose(); }}>
      <div {...s('panel')}>
        {handle && <span className="brickory-overlay__handle" aria-hidden />}
        {(title != null || !hideClose) && (
          <div {...s('header')}>
            <div className="brickory-overlay__text">
              {title != null && <h2 {...s('title')} id={id + '-t'}>{title}</h2>}
              {message != null && <p {...s('message')} id={id + '-m'}>{message}</p>}
            </div>
            {!hideClose && dismissable && <IconButton size="small" label={closeLabel} {...s('close')} onClick={onClose}><Icon name="x" /></IconButton>}
          </div>
        )}
        {children != null && <div {...s('body')}>{children}</div>}
        {footer != null && <div {...s('footer')}>{footer}</div>}
      </div>
    </dialog>
  );
}
export interface DialogProps extends OverlayProps { size?: 'small' | 'medium' | 'large' | 'full' }
/** Also called a modal. */
export function Dialog(props: DialogProps) {
  const { size = 'medium', ...p } = useProps('Dialog', props);
  return <Overlay {...p} base="brickory-dialog" data={{ 'data-size': size }} />;
}
export interface ConfirmDialogProps extends Omit<DialogProps, 'footer'> {
  confirmLabel: string;
  cancelLabel?: string;
  kind?: Extract<ButtonKind, 'primary' | 'danger'>;
  /** If this returns a promise, the button shows a spinner until it is done. */
  onConfirm: () => void | Promise<unknown>;
}
/** Asks one question. Name the button after what it does, such as "Delete". */
export function ConfirmDialog(props: ConfirmDialogProps) {
  const { confirmLabel, cancelLabel = 'Cancel', kind = 'primary', onConfirm, size = 'small', ...p } = useProps('ConfirmDialog', props);
  const [busy, setBusy] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  const go = async () => { setBusy(true); try { await onConfirm(); } finally { setBusy(false); } };
  return (
    <Dialog {...p} size={size} initialFocus={kind === 'danger' ? cancel : p.initialFocus}
      footer={<><Button ref={cancel} kind="secondary" onClick={p.onClose}>{cancelLabel}</Button><Button kind={kind} loading={busy} onClick={go}>{confirmLabel}</Button></>} />
  );
}
export interface SidePanelProps extends OverlayProps { side?: 'left' | 'right'; size?: 'small' | 'medium' | 'large' }
/** Also called offcanvas or drawer. */
export function SidePanel(props: SidePanelProps) {
  const { side = 'right', size = 'medium', ...p } = useProps('SidePanel', props);
  return <Overlay {...p} base="brickory-side-panel" data={{ 'data-side': side, 'data-size': size }} />;
}
export function BottomSheet(props: OverlayProps) {
  return <Overlay {...useProps('BottomSheet', props)} base="brickory-bottom-sheet" handle />;
}

/* ---------- Popover, menu, tooltip ---------- */
type Trigger = ReactElement<any>;
interface PopBase { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; className?: string; style?: CSSProperties; align?: 'start' | 'end' }
function usePop(p: PopBase) {
  const [open, setOpen] = useControlled(p.open, p.defaultOpen ?? false, p.onOpenChange);
  const root = useRef<HTMLSpanElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const place = usePlacement(open, root, pop, { align: p.align });
  const back = () => root.current?.querySelector<HTMLElement>('[data-brickory-trigger]')?.focus();
  useDismiss(open, [root], () => { const had = pop.current?.contains(document.activeElement); setOpen(false); if (had) back(); });
  return { open, setOpen, root, pop, side: place.side, align: place.align, back };
}
const trigger = (el: Trigger, more: Record<string, unknown>) => {
  if (!isValidElement(el)) throw new Error('The trigger must be one element, such as <Button>');
  const own = el.props as Record<string, any>;
  return cloneElement(el, { ...more, 'data-brickory-trigger': '', onClick: (e: any) => { own.onClick?.(e); (more.onClick as any)?.(e); } } as Record<string, unknown>);
};
export interface PopoverProps extends PopBase, PartProps<'header' | 'title' | 'body'> {
  trigger: Trigger;
  title?: ReactNode;
  children?: ReactNode | ((close: () => void) => ReactNode);
  closeLabel?: string;
}
export function Popover(props: PopoverProps) {
  const p = useProps('Popover', props);
  const { open, setOpen, root, pop, side, align, back } = usePop(p);
  const id = useId();
  const s = parts('brickory-popover', p);
  const close = () => { setOpen(false); back(); };
  useEffect(() => { if (open) pop.current?.focus(); }, [open, pop]);
  return (
    <span ref={root} className="brickory-anchor brickory-anchor--inline">
      {trigger(p.trigger, { onClick: () => setOpen(!open), 'aria-expanded': open, 'aria-haspopup': 'dialog', 'aria-controls': open ? id : undefined })}
      {open && (
        <div ref={pop} id={id} tabIndex={-1} role="dialog" aria-label={typeof p.title === 'string' ? p.title : undefined} className={cx('brickory-popup brickory-popup--plain brickory-popover', p.className)} style={p.style} data-side={side} data-align={align}>
          {p.title != null && <div {...s('header')}><div {...s('title')}>{p.title}</div><IconButton size="small" label={p.closeLabel ?? 'Close'} onClick={close}><Icon name="x" /></IconButton></div>}
          <div {...s('body')}>{typeof p.children === 'function' ? p.children(close) : p.children}</div>
        </div>
      )}
    </span>
  );
}

export interface MenuItem {
  label: ReactNode;
  icon?: ReactNode;
  onPress?: () => void;
  href?: string;
  danger?: boolean;
  disabled?: boolean;
  className?: string;
  key?: string;
}
export interface MenuProps extends PopBase, PartProps<'item' | 'icon' | 'label' | 'divider' | 'heading'> {
  trigger: Trigger;
  /** Use `'-'` for a line, or `{ heading: 'Name' }` for a group name. */
  items: (MenuItem | '-' | { heading: ReactNode })[];
}
export function Menu(props: MenuProps) {
  const p = useProps('Menu', props);
  const { open, setOpen, root, pop, side, align, back } = usePop(p);
  const s = parts('brickory-menu', p);
  const letters = useRef({ t: '', at: 0 });
  const sel = '[role=menuitem]:not([aria-disabled=true])';
  useEffect(() => { if (open) pop.current?.querySelector<HTMLElement>(sel)?.focus(); }, [open, pop]);
  return (
    <span ref={root} className="brickory-anchor brickory-anchor--inline">
      {trigger(p.trigger, { onClick: () => setOpen(!open), 'aria-expanded': open, 'aria-haspopup': 'menu', onKeyDown: (e: React.KeyboardEvent) => { (p.trigger.props as any).onKeyDown?.(e); if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true); } } })}
      {open && (
        <div ref={pop} role="menu" className={cx('brickory-popup brickory-menu', p.className)} style={p.style} data-side={side} data-align={align}
          onKeyDown={(e) => {
            if (moveFocus(e, sel)) return;
            if (e.key === 'Tab') setOpen(false);
            if (e.key.length === 1 && e.key !== ' ') {
              const now = Date.now();
              const l = letters.current;
              l.t = now - l.at < 600 ? l.t + e.key.toLowerCase() : e.key.toLowerCase();
              l.at = now;
              Array.from(e.currentTarget.querySelectorAll<HTMLElement>(sel)).find((x) => x.textContent?.trim().toLowerCase().startsWith(l.t))?.focus();
            }
          }}>
          {p.items.map((m, i) => {
            if (m === '-') return <div key={i} {...s('divider')} role="separator" />;
            if ('heading' in m) return <div key={i} {...s('heading')}>{m.heading}</div>;
            const El = (m.href ? 'a' : 'button') as 'button';
            return (
              <El key={m.key ?? i} {...(m.href ? { href: m.href } : { type: 'button' as const })} role="menuitem" tabIndex={-1} aria-disabled={m.disabled || undefined} data-danger={m.danger || undefined} className={cx(s('item').className, 'brickory-option', m.className)} style={s('item').style}
                onPointerMove={(e) => { if (!m.disabled) e.currentTarget.focus({ preventScroll: true }); }}
                onClick={(e) => { if (m.disabled) return e.preventDefault(); setOpen(false); back(); m.onPress?.(); }}>
                {m.icon != null && <span {...s('icon')}>{m.icon}</span>}
                <span {...s('label')}>{m.label}</span>
              </El>
            );
          })}
        </div>
      )}
    </span>
  );
}

export interface TooltipProps { label: ReactNode; children: Trigger; side?: 'top' | 'bottom' | 'right'; delay?: number; className?: string; style?: CSSProperties }
export function Tooltip(props: TooltipProps) {
  const { label, children, side = 'top', delay = 300, className, style } = useProps('Tooltip', props);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const place = usePlacement(open, root, tip, { side, align: 'center' });
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const id = useId();
  const show = (ms: number) => { clearTimeout(t.current); t.current = setTimeout(() => setOpen(true), ms); };
  const hide = () => { clearTimeout(t.current); setOpen(false); };
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <span ref={root} className="brickory-anchor brickory-anchor--inline" onPointerEnter={(e) => e.pointerType !== 'touch' && show(delay)} onPointerLeave={hide} onFocus={(e) => e.target.matches(':focus-visible') && show(0)} onBlur={hide} onKeyDown={(e) => e.key === 'Escape' && hide()} onPointerDown={hide}>
      {cloneElement(children, { 'aria-describedby': open ? id : undefined, title: undefined } as Record<string, unknown>)}
      {open && <span ref={tip} id={id} role="tooltip" className={cx('brickory-tooltip', className)} style={style} data-side={place.side}>{label}</span>}
    </span>
  );
}

/* ---------- Command menu ---------- */
export interface Command { id: string; label: string; group?: string; icon?: ReactNode; keywords?: string; onPress: () => void }
export interface CommandMenuProps extends PartProps<'search' | 'list' | 'group' | 'item' | 'empty'> {
  commands: Command[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Letter that opens it with Ctrl or Command. Set to null to turn it off. */
  shortcut?: string | null;
  placeholder?: string;
  emptyText?: ReactNode;
  className?: string;
  style?: CSSProperties;
}
export function CommandMenu(props: CommandMenuProps) {
  const { commands, open: o, onOpenChange, shortcut = 'k', placeholder = 'Search or type a command', emptyText = 'Nothing found', className, style, classNames, styles } = useProps('CommandMenu', props);
  const [open, setOpen] = useControlled(o, false, onOpenChange);
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const s = parts('brickory-command', { classNames, styles });
  useEffect(() => {
    if (!shortcut) return;
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === shortcut) { e.preventDefault(); setOpen(!open); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [shortcut, open, setOpen]);
  useEffect(() => { if (open) { setQ(''); setAt(0); } }, [open]);
  const found = commands.filter((c) => `${c.label} ${c.keywords ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  const groups = [...new Set(found.map((c) => c.group ?? ''))];
  const flat = groups.flatMap((g) => found.filter((c) => (c.group ?? '') === g));
  const run = (c?: Command) => { if (c) { setOpen(false); c.onPress(); } };
  return (
    <Overlay base="brickory-dialog brickory-command" className={className} style={style} open={open} onClose={() => setOpen(false)} hideClose aria-label={placeholder} initialFocus={input} data={{ 'data-size': 'medium' }}>
      <div {...s('search')}>
        <Icon name="search" />
        <input ref={input} role="combobox" aria-expanded aria-controls={id} aria-activedescendant={flat[at] ? id + flat[at].id : undefined} aria-label={placeholder} placeholder={placeholder} value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + flat.length) % Math.max(1, flat.length)); }
            if (e.key === 'Enter') { e.preventDefault(); run(flat[at]); }
          }} />
        <kbd className="brickory-kbd">Esc</kbd>
      </div>
      <div {...s('list')} id={id} role="listbox">
        {groups.map((g) => (
          <div key={g} role="group" aria-label={g || undefined}>
            {g && <div {...s('group')}>{g}</div>}
            {found.filter((c) => (c.group ?? '') === g).map((c) => {
              const i = flat.indexOf(c);
              return <div key={c.id} id={id + c.id} {...s('item', 'brickory-option')} role="option" aria-selected={i === at} data-active={i === at || undefined} onPointerMove={() => setAt(i)} onClick={() => run(c)}>{c.icon}<span>{c.label}</span></div>;
            })}
          </div>
        ))}
        {!flat.length && <div {...s('empty')}>{emptyText}</div>}
      </div>
    </Overlay>
  );
}
export function Divider({ className, ...rest }: HTMLAttributes<HTMLHRElement>) {
  return <hr className={cx('brickory-divider', className)} {...rest} />;
}
