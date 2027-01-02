import { useId, useRef, useState, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from 'react';
import { Icon, InList, cx, initials, parts, useProps, type AsProp, type PartProps } from './lib.js';
import { Button, Checkbox, IconButton } from './forms.js';
import { Badge } from './feedback.js';

/* ---------- Avatar ---------- */
export type Status = 'online' | 'away' | 'busy' | 'offline';
export interface StatusDotProps { status: Status; label?: string; className?: string; style?: CSSProperties }
export function StatusDot({ status, label = status, className, style }: StatusDotProps) {
  return <span className={cx('brickory-status-dot', className)} style={style} data-status={status} role="img" aria-label={label} />;
}
export interface AvatarProps extends PartProps<'image' | 'letters' | 'status'> {
  /** Used for the letters and as the spoken name. */
  name?: string;
  src?: string;
  letters?: string;
  size?: 'small' | 'medium' | 'large' | 'extra-large';
  shape?: 'round' | 'square';
  status?: Status;
  statusLabel?: string;
  /** Turn off the spoken name when the name is written beside it. */
  decorative?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function Avatar(props: AvatarProps) {
  const { name, src, letters, size = 'medium', shape = 'round', status, statusLabel, decorative, className, style, classNames, styles } = useProps('Avatar', props);
  const [bad, setBad] = useState<string>();
  const s = parts('brickory-avatar', { classNames, styles });
  const t = letters ?? (name ? initials(name) : '');
  return (
    <span className={cx('brickory-avatar', className)} style={style} data-size={size} data-shape={shape} data-kind={src && bad !== src ? 'photo' : t ? 'letters' : 'icon'}>
      <span className="brickory-avatar__face" {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name ?? 'Person' })}>
        {src && bad !== src ? <img {...s('image')} src={src} alt="" onError={() => setBad(src)} /> : t ? <span {...s('letters')}>{t}</span> : <Icon name="user" />}
      </span>
      {status && <StatusDot status={status} label={statusLabel} {...s('status')} />}
    </span>
  );
}
export interface AvatarGroupProps { people: AvatarProps[]; max?: number; size?: AvatarProps['size']; className?: string; style?: CSSProperties }
export function AvatarGroup(props: AvatarGroupProps) {
  const { people, max = 4, size = 'medium', className, style } = useProps('AvatarGroup', props);
  const more = people.length - max;
  return (
    <span className={cx('brickory-avatar-group', className)} style={style} data-size={size}>
      {people.slice(0, max).map((p, i) => <Avatar key={i} size={size} {...p} />)}
      {more > 0 && <span className="brickory-avatar brickory-avatar-group__more" data-size={size} data-shape="round"><span className="brickory-avatar__face" role="img" aria-label={`${more} more`}>+{more}</span></span>}
    </span>
  );
}
export interface PersonProps extends AvatarProps { name: string; role?: ReactNode; arrow?: boolean }
/** An avatar with a name and role beside it. */
export function Person(props: PersonProps) {
  const { role, arrow, className, style, size = 'medium', ...a } = useProps('Person', props);
  return (
    <span className={cx('brickory-person', className)} style={style} data-size={size}>
      <Avatar {...a} size={size} decorative />
      <span className="brickory-person__text"><span className="brickory-person__name">{a.name}</span>{role != null && <span className="brickory-person__role">{role}</span>}</span>
      {arrow && <Icon name="chevron-down" className="brickory-person__arrow" />}
    </span>
  );
}
export interface AvatarUploadProps extends Omit<AvatarProps, 'status'> { onFile: (file: File) => void; loading?: boolean; label?: string; accept?: string }
export function AvatarUpload(props: AvatarUploadProps) {
  const { onFile, loading, label = 'Change photo', accept = 'image/png,image/jpeg', className, style, size = 'extra-large', ...a } = useProps('AvatarUpload', props);
  const input = useRef<HTMLInputElement>(null);
  return (
    <span className={cx('brickory-avatar-upload', className)} style={style} data-loading={loading || undefined}>
      <Avatar {...a} size={size} />
      {loading ? <span className="brickory-spinner" role="status" aria-label="Loading" /> : <IconButton label={label} size="small" kind={a.src ? 'secondary' : 'primary'} onClick={() => input.current?.click()}><Icon name={a.src ? 'pencil' : 'plus'} /></IconButton>}
      <input ref={input} type="file" accept={accept} hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }} />
    </span>
  );
}
export interface CompanySwitcherProps extends HTMLAttributes<HTMLButtonElement> { name: string; note?: ReactNode; src?: string; letters?: string }
/** Use it as the trigger of a `Menu`. */
export function CompanySwitcher(props: CompanySwitcherProps) {
  const { name, note, src, letters, className, ...rest } = useProps('CompanySwitcher', props);
  return (
    <button type="button" className={cx('brickory-company-switcher', className)} {...rest}>
      <Avatar {...{ name, src, letters }} shape="square" decorative />
      <span className="brickory-person__text"><span className="brickory-person__name">{name}</span>{note != null && <span className="brickory-person__role">{note}</span>}</span>
      <Icon name="chevrons-up-down" />
    </button>
  );
}

/* ---------- Cards ---------- */
export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'>, PartProps<'picture' | 'body' | 'icon' | 'text' | 'title' | 'message' | 'footer'>, AsProp {
  title?: ReactNode;
  message?: ReactNode;
  picture?: ReactNode;
  icon?: ReactNode;
  footer?: ReactNode;
  /** Makes the whole card a link. */
  href?: string;
  /** Makes the whole card a button. */
  onPress?: () => void;
}
export function Card(props: CardProps) {
  const { title, message, picture, icon, footer, href, onPress, as, className, children, classNames, styles, ...rest } = useProps('Card', props);
  const s = parts('brickory-card', { classNames, styles });
  const press = !!href || !!onPress;
  const El: ElementType = as ?? (href ? 'a' : onPress ? 'button' : 'div');
  return (
    <El className={cx('brickory-card', className)} data-press={press || undefined} {...(href ? { href } : {})} {...(El === 'button' ? { type: 'button' } : {})} {...(onPress ? { onClick: onPress } : {})} {...rest}>
      {picture != null && <div {...s('picture')}>{picture}</div>}
      <div {...s('body')}>
        {(title != null || message != null || icon != null) && (
          <div className="brickory-card__head">
            {icon != null && <span {...s('icon')}>{icon}</span>}
            <div {...s('text')}>{title != null && <div {...s('title')}>{title}</div>}{message != null && <div {...s('message')}>{message}</div>}</div>
            {press && <Icon name="arrow-right" className="brickory-card__arrow" />}
          </div>
        )}
        {children}
        {footer != null && <div {...s('footer')}>{footer}</div>}
      </div>
    </El>
  );
}
export interface ChoiceCardsProps {
  options: { value: string; title: ReactNode; message?: ReactNode; disabled?: boolean }[];
  value: string;
  onChange: (value: string) => void;
  label: string;
  className?: string;
  style?: CSSProperties;
}
/** Big radio buttons. */
export function ChoiceCards(props: ChoiceCardsProps) {
  const { options, value, onChange, label, className, style } = useProps('ChoiceCards', props);
  const name = useId();
  return (
    <div className={cx('brickory-choice-cards', className)} style={style} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <label key={o.value} className="brickory-card brickory-choice-card" data-chosen={o.value === value || undefined} data-disabled={o.disabled || undefined}>
          <span className="brickory-card__body"><span className="brickory-card__head"><span className="brickory-card__text"><span className="brickory-card__title">{o.title}</span>{o.message != null && <span className="brickory-card__message">{o.message}</span>}</span>
            <span className="brickory-check brickory-radio"><input type="radio" className="brickory-check__input" name={name} checked={o.value === value} disabled={o.disabled} onChange={() => onChange(o.value)} /></span></span></span>
        </label>
      ))}
    </div>
  );
}
export interface PriceCardProps { plan: ReactNode; price: ReactNode; every?: ReactNode; points: ReactNode[]; suggested?: ReactNode; action?: ReactNode; actionLabel?: string; onChoose?: () => void; className?: string; style?: CSSProperties }
export function PriceCard(props: PriceCardProps) {
  const { plan, price, every, points, suggested, action, actionLabel = 'Choose plan', onChoose, className, style } = useProps('PriceCard', props);
  return (
    <div className={cx('brickory-card brickory-price-card', className)} style={style} data-suggested={suggested ? true : undefined}>
      <div className="brickory-card__body">
        <div className="brickory-price-card__top"><span className="brickory-card__title">{plan}</span>{suggested && <Badge tone="brand">{suggested === true ? 'Suggested' : suggested}</Badge>}</div>
        <div className="brickory-price-card__price"><strong>{price}</strong> {every}</div>
        <ul className="brickory-price-card__points">{points.map((p, i) => <li key={i}><Icon name="check" />{p}</li>)}</ul>
        {action ?? <Button fullWidth kind={suggested ? 'primary' : 'secondary'} onClick={onChoose}>{actionLabel}</Button>}
      </div>
    </div>
  );
}
export interface NumberCardProps extends PartProps<'label' | 'value' | 'note'> { label: ReactNode; value: ReactNode; note?: ReactNode; change?: 'up' | 'down' | 'same'; /** For numbers where down is good, such as problems. */ goodWhen?: 'up' | 'down'; className?: string; style?: CSSProperties }
export function NumberCard(props: NumberCardProps) {
  const { label, value, note, change, goodWhen = 'up', className, style, classNames, styles } = useProps('NumberCard', props);
  const s = parts('brickory-number-card', { classNames, styles });
  return (
    <div className={cx('brickory-card brickory-number-card', className)} style={style} data-mood={!change || change === 'same' ? undefined : change === goodWhen ? 'good' : 'bad'}>
      <div {...s('label')}>{label}</div>
      <div {...s('value')}>{value}</div>
      {note != null && <div {...s('note')}>{change && <Icon name={change === 'up' ? 'chevron-up' : change === 'down' ? 'chevron-down' : 'minus'} size={16} />}{note}</div>}
    </div>
  );
}

/* ---------- List ---------- */
export interface ListItemProps extends Omit<HTMLAttributes<HTMLElement>, 'title'>, PartProps<'start' | 'text' | 'title' | 'note' | 'end'>, AsProp { title: ReactNode; note?: ReactNode; start?: ReactNode; end?: ReactNode; href?: string; onPress?: () => void; /** Shows this line as the chosen one. */ chosen?: boolean }
export function ListItem(props: ListItemProps) {
  const { title, note, start, end, href, onPress, chosen, as, className, classNames, styles, ...rest } = useProps('ListItem', props);
  const s = parts('brickory-list-item', { classNames, styles });
  const press = !!href || !!onPress;
  const El: ElementType = as ?? (href ? 'a' : onPress ? 'button' : 'div');
  return (
    <li className="brickory-list__row">
      <El className={cx('brickory-list-item', className)} data-press={press || undefined} {...(chosen ? { 'data-chosen': true, 'aria-current': 'true' } : {})} {...(href ? { href } : {})} {...(El === 'button' ? { type: 'button' } : {})} {...(onPress ? { onClick: onPress } : {})} {...rest}>
        {start != null && <span {...s('start')}>{start}</span>}
        <span {...s('text')}><span {...s('title')}>{title}</span>{note != null && <span {...s('note')}>{note}</span>}</span>
        {end != null && <span {...s('end')}>{end}</span>}
        {press && <Icon name="chevron-right" className="brickory-list-item__arrow" />}
      </El>
    </li>
  );
}
export function List({ className, ...rest }: HTMLAttributes<HTMLUListElement>) {
  return <InList.Provider value><ul className={cx('brickory-list', className)} {...rest} /></InList.Provider>;
}

/* ---------- Table ---------- */
export interface Column<T> { key: string; header: ReactNode; cell?: (row: T) => ReactNode; sort?: (a: T, b: T) => number; align?: 'start' | 'end'; width?: number | string; className?: string }
export interface TableProps<T> extends PartProps<'table' | 'head' | 'row' | 'cell' | 'empty'> {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** What this table shows, for screen readers. */
  caption: string;
  onRowPress?: (row: T) => void;
  chosen?: string[];
  onChosenChange?: (keys: string[]) => void;
  empty?: ReactNode;
  /** On phones, each row becomes a small card. */
  stackOnPhone?: boolean;
  chooseAllLabel?: string;
  chooseLabel?: string;
  className?: string;
  style?: CSSProperties;
}
export function Table<T>(props: TableProps<T>) {
  const { columns, rows, rowKey, caption, onRowPress, chosen, onChosenChange, empty, stackOnPhone, chooseAllLabel = 'Choose all', chooseLabel = 'Choose row', className, style, classNames, styles } = useProps('Table', props);
  const s = parts('brickory-table', { classNames, styles });
  const [by, setBy] = useState<{ key: string; down: boolean } | null>(null);
  const col = columns.find((c) => c.key === by?.key);
  const list = col?.sort ? [...rows].sort((a, b) => col.sort!(a, b) * (by!.down ? -1 : 1)) : rows;
  const pick = !!onChosenChange;
  const set = chosen ?? [];
  return (
    <div className={cx('brickory-table', className)} style={style} data-stack={stackOnPhone || undefined}>
      <table {...s('table')}>
        <caption className="brickory-spoken">{caption}</caption>
        <thead {...s('head')}><tr>
          {pick && <th className="brickory-table__pick"><Checkbox aria-label={chooseAllLabel} checked={rows.length > 0 && set.length === rows.length} mixed={set.length > 0 && set.length < rows.length} onChange={(e) => onChosenChange!(e.target.checked ? rows.map(rowKey) : [])} /></th>}
          {columns.map((c) => (
            <th key={c.key} scope="col" data-align={c.align} className={c.className} style={{ width: c.width }} aria-sort={by?.key === c.key ? (by.down ? 'descending' : 'ascending') : undefined}>
              {c.sort ? <button type="button" className="brickory-table__sort" onClick={() => setBy(by?.key === c.key ? (by.down ? null : { key: c.key, down: true }) : { key: c.key, down: false })}>{c.header}<Icon name={by?.key === c.key ? (by.down ? 'chevron-down' : 'chevron-up') : 'chevrons-up-down'} size={14} /></button> : c.header}
            </th>
          ))}
        </tr></thead>
        <tbody>
          {list.map((r) => {
            const k = rowKey(r);
            return (
              <tr key={k} {...s('row')} data-press={onRowPress ? true : undefined} data-chosen={set.includes(k) || undefined} tabIndex={onRowPress ? 0 : undefined}
                onClick={onRowPress && ((e) => { if (!(e.target as HTMLElement).closest('button,a,input,label')) onRowPress(r); })}
                onKeyDown={onRowPress && ((e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onRowPress(r); })}>
                {pick && <td className="brickory-table__pick"><Checkbox aria-label={chooseLabel} checked={set.includes(k)} onChange={(e) => onChosenChange!(e.target.checked ? [...set, k] : set.filter((x) => x !== k))} /></td>}
                {columns.map((c) => <td key={c.key} {...s('cell', c.className)} data-align={c.align} data-label={typeof c.header === 'string' ? c.header : undefined}>{c.cell ? c.cell(r) : ((r as Record<string, ReactNode>)[c.key] ?? null)}</td>)}
              </tr>
            );
          })}
          {!rows.length && empty != null && <tr><td {...s('empty')} colSpan={columns.length + (pick ? 1 : 0)}>{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Timeline, rating ---------- */
export interface TimelineProps { items: { title: ReactNode; note?: ReactNode; state?: 'done' | 'now' | 'next' }[]; className?: string; style?: CSSProperties }
export function Timeline(props: TimelineProps) {
  const { items, className, style } = useProps('Timeline', props);
  return (
    <ol className={cx('brickory-timeline', className)} style={style}>
      {items.map((t, i) => <li key={i} className="brickory-timeline__item" data-state={t.state ?? 'done'}><span className="brickory-timeline__mark" aria-hidden>{(t.state ?? 'done') === 'done' && <Icon name="check" size={14} />}</span><span className="brickory-timeline__text"><span className="brickory-timeline__title">{t.title}</span>{t.note != null && <span className="brickory-timeline__note">{t.note}</span>}</span></li>)}
    </ol>
  );
}
export interface StarRatingProps { value: number; onChange?: (value: number) => void; max?: number; label?: string; starLabel?: (n: number) => string; className?: string; style?: CSSProperties }
export function StarRating(props: StarRatingProps) {
  const { value, onChange, max = 5, label = 'Rating', starLabel = (n: number) => `${n} ${n === 1 ? 'star' : 'stars'}`, className, style } = useProps('StarRating', props);
  const name = useId();
  const [hover, setHover] = useState(0);
  const all = Array.from({ length: max }, (_, i) => i + 1);
  if (!onChange) return <span className={cx('brickory-stars', className)} style={style} role="img" aria-label={`${value} of ${max}`}>{all.map((n) => <Icon key={n} name="star" className={n <= Math.round(value) ? 'brickory-stars__on' : undefined} />)}</span>;
  return (
    <span className={cx('brickory-stars', className)} style={style} role="radiogroup" aria-label={label} onPointerLeave={() => setHover(0)}>
      {all.map((n) => <label key={n} onPointerEnter={() => setHover(n)}><input type="radio" className="brickory-spoken" name={name} checked={value === n} onChange={() => onChange(n)} aria-label={starLabel(n)} /><Icon name="star" className={n <= (hover || value) ? 'brickory-stars__on' : undefined} /></label>)}
    </span>
  );
}
