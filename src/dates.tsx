import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Icon, cx, parts, useControlled, useDismiss, useFieldId, usePlacement, useProps, type PartProps } from './lib.js';
import { IconButton, TextField, type TextFieldProps } from './forms.js';

/* Dates are plain "2027-01-14" strings, so time zones can never move them by a day. */
const pad = (n: number) => String(n).padStart(2, '0');
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
};
const add = (iso: string, days: number) => { const d = fromISO(iso); d.setDate(d.getDate() + days); return toISO(d); };
const addMonth = (iso: string, n: number) => {
  const d = fromISO(iso);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return toISO(d);
};
export type DateRange = [string, string | null];

export interface CalendarProps extends PartProps<'header' | 'title' | 'weekday' | 'day' | 'grid'> {
  /** "2027-01-14", or a first and last day when `range` is on. */
  value?: string | DateRange | null;
  defaultValue?: string | DateRange | null;
  onChange?: (value: any) => void;
  range?: boolean;
  min?: string;
  max?: string;
  isDisabled?: (day: string) => boolean;
  /** 0 is Sunday, 1 is Monday. */
  weekStart?: number;
  locale?: string;
  previousLabel?: string;
  nextLabel?: string;
  autoFocus?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function Calendar(props: CalendarProps) {
  const { value, defaultValue = null, onChange, range, min, max, isDisabled, weekStart = 1, locale = 'en-IN', previousLabel = 'Previous month', nextLabel = 'Next month', autoFocus, className, style, classNames, styles } = useProps('Calendar', props);
  const [v, setV] = useControlled<string | DateRange | null>(value, defaultValue, onChange);
  const s = parts<'header' | 'title' | 'weekday' | 'day' | 'grid'>('brickory-calendar', { classNames, styles });
  const [from, to] = Array.isArray(v) ? v : [v, v];
  const [today, setToday] = useState<string | null>(null);
  const [cursor, setCursor] = useState(from ?? min ?? '');
  const [hover, setHover] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const move = useRef(!!autoFocus);
  // Today is read in the browser only, so server and browser always match.
  useEffect(() => { const t = toISO(new Date()); setToday(t); setCursor((c) => c || t); }, []);
  useEffect(() => { if (from) setCursor(from); }, [from]);
  useEffect(() => {
    if (move.current && cursor) { grid.current?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus(); move.current = false; }
  }, [cursor]);
  const month = cursor.slice(0, 7);
  const days = useMemo(() => {
    if (!month) return [];
    const first = fromISO(month + '-01');
    const lead = (first.getDay() - weekStart + 7) % 7;
    const n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return Array.from({ length: Math.ceil((lead + n) / 7) * 7 }, (_, i) => add(month + '-01', i - lead));
  }, [month, weekStart]);
  const fmt = useMemo(() => ({
    month: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
    week: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
    long: new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  }), [locale]);
  const off = (d: string) => (!!min && d < min) || (!!max && d > max) || !!isDisabled?.(d);
  const pick = (d: string) => {
    if (off(d)) return;
    if (!range) return setV(d);
    if (!from || to || !Array.isArray(v)) return setV([d, null]);
    setV(d < from ? [d, from] : [from, d]);
  };
  const key = (e: KeyboardEvent) => {
    const step: Record<string, () => string> = {
      ArrowLeft: () => add(cursor, -1), ArrowRight: () => add(cursor, 1), ArrowUp: () => add(cursor, -7), ArrowDown: () => add(cursor, 7),
      PageUp: () => addMonth(cursor, e.shiftKey ? -12 : -1), PageDown: () => addMonth(cursor, e.shiftKey ? 12 : 1),
      Home: () => add(cursor, -((fromISO(cursor).getDay() - weekStart + 7) % 7)), End: () => add(cursor, 6 - ((fromISO(cursor).getDay() - weekStart + 7) % 7)),
    };
    if (!step[e.key]) return;
    e.preventDefault();
    move.current = true;
    setCursor(step[e.key]());
  };
  const end = range ? (Array.isArray(v) ? to ?? hover : null) : null;
  const [lo, hi] = from && end ? (from < end ? [from, end] : [end, from]) : [from, from];
  return (
    <div className={cx('brickory-calendar', className)} style={style}>
      <div {...s('header')}>
        <IconButton size="small" label={previousLabel} onClick={() => setCursor(addMonth(cursor, -1))}><Icon name="chevron-left" /></IconButton>
        <div {...s('title')} aria-live="polite">{month && fmt.month.format(fromISO(month + '-01'))}</div>
        <IconButton size="small" label={nextLabel} onClick={() => setCursor(addMonth(cursor, 1))}><Icon name="chevron-right" /></IconButton>
      </div>
      <div ref={grid} {...s('grid')} role="grid" onKeyDown={key} onPointerLeave={() => setHover(null)}>
        <div role="row" className="brickory-calendar__row">
          {days.slice(0, 7).map((d) => <span key={d} {...s('weekday')} role="columnheader">{fmt.week.format(fromISO(d))}</span>)}
        </div>
        {Array.from({ length: days.length / 7 }, (_, w) => (
          <div role="row" className="brickory-calendar__row" key={w}>
            {days.slice(w * 7, w * 7 + 7).map((d) => {
              const chosen = d === from || d === to;
              return (
                <span role="gridcell" key={d} aria-selected={chosen} className="brickory-calendar__cell" data-in-range={(range && lo && hi && d >= lo && d <= hi && lo !== hi) || undefined} data-edge={lo !== hi ? (d === lo ? 'start' : d === hi ? 'end' : undefined) : undefined}>
                  <button type="button" {...s('day')} data-day={d} data-chosen={chosen || undefined} data-today={d === today || undefined} data-outside={d.slice(0, 7) !== month || undefined}
                    aria-label={fmt.long.format(fromISO(d))} aria-current={d === today ? 'date' : undefined} disabled={off(d)} tabIndex={d === cursor ? 0 : -1}
                    onPointerEnter={() => range && setHover(d)} onClick={() => pick(d)}>
                    {Number(d.slice(8))}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Reads what people type: "14/1/2027", "14 Jan 2027", "2027-01-14". Day comes before month. */
export function parseDate(text: string): string | null {
  const t = text.trim().toLowerCase();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  let y = 0, mo = 0, d = 0;
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = t.match(/^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{2}|\d{4})$/))) [d, mo, y] = [+m[1], +m[2], +m[3]];
  else if ((m = t.match(/^(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s+(\d{2}|\d{4})$/))) {
    [d, mo, y] = [+m[1], 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2]) / 3 + 1, +m[3]];
  } else return null;
  if (y < 100) y += 2000;
  const x = new Date(y, mo - 1, d);
  return x.getFullYear() === y && x.getMonth() === mo - 1 && x.getDate() === d ? toISO(x) : null;
}

type PickerField = Omit<TextFieldProps, 'value' | 'defaultValue' | 'onChange' | 'type' | 'start' | 'end' | 'min' | 'max'>;
export interface DatePickerProps extends PickerField {
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
  min?: string;
  max?: string;
  isDisabled?: (day: string) => boolean;
  weekStart?: number;
  locale?: string;
  format?: (iso: string) => string;
  openLabel?: string;
  /** Shown when the typed text is not a date. */
  wrongText?: string;
}
export function DatePicker(props: DatePickerProps) {
  const { value, defaultValue = null, onChange, min, max, isDisabled, weekStart, locale = 'en-IN', format, openLabel = 'Open calendar', wrongText = 'Type a date like 14 Jan 2027', className, error, name, ...rest } = useProps('DatePicker', props);
  const [v, setV] = useControlled<string | null>(value, defaultValue, onChange);
  const show = format ?? ((s: string) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(fromISO(s)));
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const place = usePlacement(open, root, pop);
  const close = () => { setOpen(false); input.current?.focus(); };
  useDismiss(open, [root], () => setOpen(false));
  const done = () => {
    if (text === null) return;
    if (!text.trim()) { setV(null); setWrong(false); setText(null); return; }
    const d = parseDate(text);
    const bad = !d || (!!min && d < min) || (!!max && d > max) || !!isDisabled?.(d);
    setWrong(bad);
    if (!bad) { setV(d); setText(null); }
  };
  return (
    <div ref={root} className={cx('brickory-anchor brickory-date-picker', className)}>
      <TextField ref={input} {...rest} error={error ?? (wrong ? wrongText : undefined)} value={text ?? (v ? show(v) : '')} autoComplete="off"
        onChange={(e) => { setText(e.target.value); setWrong(false); }}
        onBlur={(e) => { done(); rest.onBlur?.(e); }}
        onKeyDown={(e) => { if (e.key === 'Enter') done(); if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); } rest.onKeyDown?.(e); }}
        end={<IconButton size="small" label={openLabel} aria-expanded={open} aria-haspopup="dialog" disabled={rest.disabled} onClick={() => setOpen(!open)}><Icon name="calendar" /></IconButton>} />
      {open && (
        <div ref={pop} className="brickory-popup brickory-popup--plain" role="dialog" aria-label={openLabel} data-side={place.side} data-align={place.align}>
          <Calendar {...{ min, max, isDisabled, weekStart, locale }} value={v} autoFocus onChange={(d: string) => { setV(d); setText(null); setWrong(false); close(); }} />
        </div>
      )}
      {name && <input type="hidden" name={name} value={v ?? ''} />}
    </div>
  );
}

/** Reads "9:30 am", "930", "21:15". Returns "09:30". */
export function parseTime(text: string): string | null {
  const m = text.trim().toLowerCase().match(/^(\d{1,2})[:.]?(\d{2})?\s*(am|pm|a|p)?$/);
  if (!m) return null;
  let h = +m[1];
  const min = +(m[2] ?? 0);
  if (m[3]) { if (h < 1 || h > 12) return null; h = (h % 12) + (m[3][0] === 'p' ? 12 : 0); }
  return h < 24 && min < 60 ? `${pad(h)}:${pad(min)}` : null;
}
const time12 = (t: string) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`; };

export interface TimePickerProps extends PickerField {
  /** "09:30", always in 24-hour form. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string | null) => void;
  /** Minutes between two choices. */
  step?: number;
  min?: string;
  max?: string;
  format?: (t: string) => string;
  wrongText?: string;
}
export function TimePicker(props: TimePickerProps) {
  const { value, defaultValue = null, onChange, step = 30, min = '00:00', max = '23:59', format = time12, wrongText = 'Type a time like 9:30 am', className, error, name, id: given, ...rest } = useProps('TimePicker', props);
  const id = useFieldId(given);
  const [v, setV] = useControlled<string | null>(value, defaultValue, onChange);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const [at, setAt] = useState(-1);
  const root = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const place = usePlacement(open, root, pop);
  useDismiss(open, [root], () => setOpen(false));
  const list = useMemo(() => Array.from({ length: Math.ceil(1440 / step) }, (_, i) => `${pad(Math.floor((i * step) / 60))}:${pad((i * step) % 60)}`).filter((t) => t >= min && t <= max), [step, min, max]);
  const show = () => { if (open) return; const i = list.findIndex((t) => t >= (v ?? '09:00')); setAt(i); setOpen(true); };
  useEffect(() => { pop.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }); }, [at, open]);
  const set = (t: string | null) => { setV(t); setText(null); setWrong(false); setOpen(false); };
  const done = () => {
    if (text === null) return;
    if (!text.trim()) return set(null);
    const t = parseTime(text);
    if (!t || t < min || t > max) return setWrong(true);
    set(t);
  };
  return (
    <div ref={root} className={cx('brickory-anchor brickory-time-picker', className)}>
      <TextField {...rest} id={id} error={error ?? (wrong ? wrongText : undefined)} role="combobox" aria-expanded={open} aria-controls={id + '-list'} aria-activedescendant={open && at >= 0 ? `${id}-t${at}` : undefined} autoComplete="off"
        value={text ?? (v ? format(v) : '')}
        onChange={(e) => { setText(e.target.value); setWrong(false); }}
        onClick={(e) => { show(); rest.onClick?.(e); }}
        onBlur={(e) => { done(); setOpen(false); rest.onBlur?.(e); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) show(); else setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length); }
          if (e.key === 'Enter') { if (text !== null) done(); else if (open && list[at]) { e.preventDefault(); set(list[at]); } }
          rest.onKeyDown?.(e);
        }}
        end={<Icon name="clock" />} />
      {open && (
        <div ref={pop} id={id + '-list'} className="brickory-popup" role="listbox" data-side={place.side} data-wide onPointerDown={(e) => e.preventDefault()}>
          {list.map((t, i) => <div key={t} id={`${id}-t${i}`} role="option" className="brickory-option" aria-selected={t === v} data-active={i === at || undefined} onPointerMove={() => setAt(i)} onClick={() => set(t)}><span>{format(t)}</span>{t === v && <Icon name="check" />}</div>)}
        </div>
      )}
      {name && <input type="hidden" name={name} value={v ?? ''} />}
    </div>
  );
}
