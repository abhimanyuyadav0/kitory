import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon, cx, parts, useProps, type IconName, type PartProps } from './lib.js';
import { IconButton } from './forms.js';

export type Tone = 'neutral' | 'brand' | 'info' | 'success' | 'warning' | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> { tone?: Tone }
export function Badge(props: BadgeProps) {
  const { tone = 'neutral', className, ...rest } = useProps('Badge', props);
  return <span className={cx('brickory-badge', className)} data-tone={tone} {...rest} />;
}

const ICON: Record<string, IconName> = { info: 'info', success: 'circle-check', warning: 'triangle-alert', danger: 'circle-alert' };
export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>, PartProps<'icon' | 'body' | 'title' | 'message' | 'actions'> {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  title?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  onClose?: () => void;
  closeLabel?: string;
}
export function Alert(props: AlertProps) {
  const { tone = 'info', title, icon, actions, onClose, closeLabel = 'Close', className, children, classNames, styles, ...rest } = useProps('Alert', props);
  const s = parts('brickory-alert', { classNames, styles });
  return (
    <div className={cx('brickory-alert', className)} data-tone={tone} role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'} {...rest}>
      {icon !== null && <span {...s('icon')}>{icon ?? <Icon name={ICON[tone]} />}</span>}
      <div {...s('body')}>
        {title != null && <div {...s('title')}>{title}</div>}
        {children != null && <div {...s('message')}>{children}</div>}
        {actions != null && <div {...s('actions')}>{actions}</div>}
      </div>
      {onClose && <IconButton size="small" label={closeLabel} onClick={onClose}><Icon name="x" /></IconButton>}
    </div>
  );
}

/* ---------- Toast ---------- */
export interface ToastOptions {
  tone?: 'neutral' | 'success' | 'danger' | 'loading';
  action?: { label: string; onPress: () => void };
  /** Milliseconds. 0 keeps it until someone closes it. Danger and loading stay by default. */
  duration?: number;
  id?: string;
  className?: string;
  style?: CSSProperties;
}
interface ToastItem extends ToastOptions { id: string; message: ReactNode }
export interface ToastApi {
  /** Shows a toast and returns its id. Use the same id again to replace it. */
  show: (message: ReactNode, options?: ToastOptions) => string;
  close: (id: string) => void;
}
const ToastContext = createContext<ToastApi | null>(null);
export function useToast(): ToastApi {
  const c = useContext(ToastContext);
  if (!c) throw new Error('useToast needs <ToastProvider> above it');
  return c;
}
export interface ToastProviderProps {
  children: ReactNode;
  position?: 'bottom' | 'bottom-start' | 'bottom-end' | 'top' | 'top-start' | 'top-end';
  className?: string;
  closeLabel?: string;
  max?: number;
}
export function ToastProvider(props: ToastProviderProps) {
  const { children, position = 'bottom', className, closeLabel = 'Close', max = 4 } = useProps('ToastProvider', props);
  const [list, setList] = useState<ToastItem[]>([]);
  const n = useRef(0);
  const anchor = useRef<HTMLSpanElement>(null);
  const [host, setHost] = useState<Element | null>(null);
  // Stay inside the nearest Brickory root, so theme and mode still apply.
  useEffect(() => setHost(anchor.current?.closest('.brickory-root') ?? document.body), []);
  const box = useRef<HTMLDivElement>(null);
  // Goes back on top each time, so a toast also shows above an open dialog.
  useEffect(() => {
    const b = box.current;
    if (!b?.showPopover) return;
    if (b.matches(':popover-open')) b.hidePopover();
    if (list.length) b.showPopover();
  }, [list.length, host]);
  const close = useCallback((id: string) => setList((l) => l.filter((t) => t.id !== id)), []);
  const show = useCallback((message: ReactNode, o: ToastOptions = {}) => {
    const id = o.id ?? `t${++n.current}`;
    setList((l) => (l.some((t) => t.id === id) ? l.map((t) => (t.id === id ? { ...o, id, message } : t)) : [...l, { ...o, id, message }].slice(-max)));
    return id;
  }, [max]);
  const api = useMemo(() => ({ show, close }), [show, close]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <span ref={anchor} hidden />
      {host && createPortal(
        <div ref={box} {...{ popover: 'manual' }} className={cx('brickory-toasts', className)} data-position={position} role="region" aria-live="polite">
          {list.map((t) => <Toast key={t.id} {...t} closeLabel={closeLabel} onClose={() => close(t.id)} />)}
        </div>, host)}
    </ToastContext.Provider>
  );
}
function Toast({ message, tone = 'neutral', action, duration, onClose, closeLabel, className, style }: ToastItem & { onClose: () => void; closeLabel: string }) {
  const ms = duration ?? (tone === 'danger' || tone === 'loading' ? 0 : 5000);
  const [hold, setHold] = useState(false);
  const fn = useRef(onClose);
  fn.current = onClose;
  useEffect(() => {
    if (!ms || hold) return;
    const t = setTimeout(() => fn.current(), ms);
    return () => clearTimeout(t);
  }, [ms, hold, message]);
  return (
    <div className={cx('brickory-toast', className)} style={style} data-tone={tone} role={tone === 'danger' ? 'alert' : undefined} onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <span className="brickory-toast__icon">{tone === 'loading' ? <span className="brickory-spinner" /> : <Icon name={tone === 'success' ? 'check' : tone === 'danger' ? 'circle-alert' : 'info'} size={16} />}</span>
      <span className="brickory-toast__message">{message}</span>
      {action && <button type="button" className="brickory-toast__action" onClick={() => { action.onPress(); onClose(); }}>{action.label}</button>}
      {tone === 'danger' && <button type="button" className="brickory-toast__close" aria-label={closeLabel} onClick={onClose}><Icon name="x" size={16} /></button>}
    </div>
  );
}

/* ---------- Progress, spinner, skeleton, empty ---------- */
export interface ProgressBarProps extends PartProps<'top' | 'label' | 'value' | 'track' | 'bar'> {
  value: number;
  max?: number;
  label?: ReactNode;
  format?: (value: number, max: number) => ReactNode;
  className?: string;
  style?: CSSProperties;
}
export function ProgressBar(props: ProgressBarProps) {
  const { value, max = 100, label, format = (v: number, m: number) => Math.round((v / m) * 100) + '%', className, style, classNames, styles } = useProps('ProgressBar', props);
  const s = parts('brickory-progress', { classNames, styles });
  const p = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className={cx('brickory-progress', className)} style={style} data-done={p === 100 || undefined}>
      {label != null && <div {...s('top')}><span {...s('label')}>{label}</span><span {...s('value')}>{format(value, max)}</span></div>}
      <div {...s('track')} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={typeof label === 'string' ? label : undefined}>
        <div {...s('bar')} style={{ width: p + '%', ...styles?.bar }} />
      </div>
    </div>
  );
}
export interface SpinnerProps { size?: 'small' | 'medium' | 'large'; label?: string; className?: string; style?: CSSProperties }
export function Spinner(props: SpinnerProps) {
  const { size = 'medium', label = 'Loading', className, style } = useProps('Spinner', props);
  return <span className={cx('brickory-spinner', className)} style={style} data-size={size} role="status" aria-label={label} />;
}
export interface SkeletonProps { shape?: 'line' | 'circle' | 'block'; width?: number | string; height?: number | string; className?: string; style?: CSSProperties }
export function Skeleton(props: SkeletonProps) {
  const { shape = 'line', width, height, className, style } = useProps('Skeleton', props);
  return <span className={cx('brickory-skeleton', className)} data-shape={shape} style={{ width, height, ...style }} aria-hidden />;
}
export interface EmptyStateProps extends PartProps<'icon' | 'title' | 'message' | 'action'> {
  kind?: 'empty' | 'no-results' | 'offline' | 'no-access';
  icon?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  style?: CSSProperties;
}
export function EmptyState(props: EmptyStateProps) {
  const { kind = 'empty', icon, title, children, action, className, style, classNames, styles } = useProps('EmptyState', props);
  const s = parts('brickory-empty', { classNames, styles });
  return (
    <div className={cx('brickory-empty', className)} style={style} data-kind={kind}>
      {icon !== null && <div {...s('icon')}>{icon ?? <Icon name={({ empty: 'folder', 'no-results': 'search', offline: 'wifi-off', 'no-access': 'lock' } as const)[kind]} size={24} />}</div>}
      <div {...s('title')}>{title}</div>
      {children != null && <div {...s('message')}>{children}</div>}
      {action != null && <div {...s('action')}>{action}</div>}
    </div>
  );
}
