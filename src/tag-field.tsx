import { useEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { cx, parts, useControlled, useDismiss, useFieldId, usePlacement, useProps } from './lib.js';
import { FieldShell, Tag, type FieldPart, type FieldProps } from './forms.js';

export interface TagSuggestion {
  value: string;
  label: string;
  /** A second, quieter line. */
  note?: ReactNode;
}
/** The first problem among the values, or nothing. Use it to stop a form before sending. */
export function firstProblem(values: readonly string[], check: (value: string) => string | undefined | null): string | undefined {
  for (const v of values) {
    const problem = check(v);
    if (problem) return problem;
  }
  return undefined;
}

export type TagFieldPart = FieldPart | 'tags' | 'tag' | 'list' | 'option' | 'empty' | 'count';
export interface TagFieldProps extends FieldProps<TagFieldPart> {
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
  suggestions?: readonly (string | TagSuggestion)[];
  /** For lists from a server: called while someone types. Turns off built-in filtering. */
  onSearch?: (text: string) => void;
  loading?: boolean;
  /** A text here makes that tag red, and shows under the field. */
  check?: (value: string) => string | undefined | null;
  /** Only values from `suggestions` can be added. */
  onlySuggestions?: boolean;
  max?: number;
  separators?: string[];
  placeholder?: string;
  renderTag?: (tag: TagSuggestion) => ReactNode;
  addText?: (text: string) => ReactNode;
  emptyText?: (text: string) => ReactNode;
  countText?: (count: number, max: number) => ReactNode;
  /** Words for screen readers. */
  tagsLabel?: string;
  removeLabel?: (label: string) => string;
  addedText?: (label: string) => string;
  removedText?: (label: string) => string;
  repeatText?: (label: string) => string;
  markedText?: (label: string) => string;
  maxText?: (max: number) => string;
  invalidLabel?: string;
  loadingLabel?: string;
  /** Adds one hidden input for each value, for ordinary forms. */
  name?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  id?: string;
  className?: string;
  style?: CSSProperties;
}

const same = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();
const COMMA = [',', ';'];

/** Type anything, and it becomes a tag. */
export function TagField(props: TagFieldProps) {
  const p = useProps('TagField', props);
  const {
    suggestions, onSearch, loading, check, onlySuggestions, max = Infinity, separators = COMMA, placeholder, renderTag,
    addText = (t: string) => `Add “${t}”`, emptyText = (t: string) => `Nothing matches “${t}”`, countText = (n: number, of: number) => `${n} of ${of}`,
    tagsLabel = 'Added', removeLabel = (l: string) => `Remove ${l}`, addedText = (l: string) => `${l} added`, removedText = (l: string) => `${l} removed`,
    repeatText = (l: string) => `${l} is already there`, markedText = (l: string) => `${l} marked. Press Delete to remove it.`,
    maxText = (n: number) => `No more can be added. The most is ${n}.`, invalidLabel, loadingLabel = 'Loading',
    name, disabled, readOnly, required, autoFocus, id: given, label, help, error, className, style, classNames, styles,
  } = p;
  const id = useFieldId(given);
  const s = parts<TagFieldPart>('brickory-tag-field', p);
  const field = parts<TagFieldPart>('brickory-field', p);
  const [values, setValues] = useControlled<string[]>(p.value, p.defaultValue ?? [], p.onChange);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  /* The chosen line. `keys` says it was reached with the arrow keys, so Enter may take it. */
  const [at, setAt] = useState({ i: -1, keys: false });
  /* The marked tag. `walked` says the arrow keys brought us there. */
  const [mark, setMark] = useState<{ i: number; walked: boolean } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [said, setSaid] = useState({ text: '', n: 0 });
  const say = (t: string) => setSaid((o) => ({ text: t, n: o.n + 1 }));
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const editAt = useRef<number | null>(null);

  /* Labels are remembered, so a tag keeps its name when a server sends a new list. */
  const known = useRef(new Map<string, TagSuggestion>());
  const all: TagSuggestion[] = (suggestions ?? []).map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  for (const o of all) known.current.set(o.value, o);
  const tagOf = (v: string): TagSuggestion => known.current.get(v) ?? { value: v, label: v };
  const match = (t: string) => all.find((o) => same(o.label, t) || same(o.value, t));

  const full = values.length >= max;
  const locked = !!disabled || !!readOnly;
  const typed = text.trim();
  const found = all.filter((o) => !values.some((v) => same(v, o.value)) && (onSearch || !typed || o.label.toLocaleLowerCase().includes(typed.toLocaleLowerCase()) || o.value.toLocaleLowerCase().includes(typed.toLocaleLowerCase())));
  const addLine = !onlySuggestions && !!typed && !match(typed);
  const lines = loading ? 0 : found.length + (addLine ? 1 : 0);
  const shown = open && !locked && !full && (suggestions !== undefined || !!onSearch) && (lines > 0 || !!loading || !!typed);
  const place = usePlacement(shown, root, list);
  const close = () => { setOpen(false); setAt({ i: -1, keys: false }); };
  useDismiss(shown, [root, list], close);
  useEffect(() => { list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }); }, [at.i, shown]);
  useEffect(() => {
    if (flash === null) return;
    const t = setTimeout(() => setFlash(null), 900);
    return () => clearTimeout(t);
  }, [flash, said.n]);

  /** Adds all at once, with one `onChange`. Returns the texts that could not be added. */
  const add = (texts: string[]) => {
    const next = [...values];
    const added: string[] = [];
    const left: string[] = [];
    let spot = editAt.current ?? next.length;
    let repeat: string | null = null;
    for (const raw of texts) {
      const t = raw.trim();
      if (!t) continue;
      const hit = match(t);
      const value = hit?.value ?? t;
      const old = next.find((v) => same(v, value));
      if (old !== undefined) { repeat = old; continue; }
      /* Past the most allowed, the rest is dropped: a full field takes no typing, so text left in it would be stuck. */
      if (next.length >= max) continue;
      if (onlySuggestions && !hit) { left.push(t); continue; }
      next.splice(spot++, 0, value);
      added.push(tagOf(value).label);
    }
    /* A changed tag went back to its place; whatever comes next goes at the end. */
    editAt.current = null;
    if (added.length) {
      setValues(next);
      say(added.map(addedText).join(', ') + (next.length >= max ? '. ' + maxText(max) : ''));
    } else if (repeat !== null) say(repeatText(tagOf(repeat).label));
    if (repeat !== null) setFlash(repeat);
    return left;
  };
  const commit = () => {
    if (!typed) return;
    const left = add([text]);
    setText(left.join(', '));
    if (!left.length) close();
  };
  const remove = (i: number) => {
    say(removedText(tagOf(values[i]).label));
    setValues(values.filter((_, k) => k !== i));
  };
  const markTag = (i: number, walked: boolean) => { setMark({ i, walked }); close(); say(markedText(tagOf(values[i]).label)); };
  const editable = (v: string) => !locked && !onlySuggestions && !known.current.has(v);
  const edit = (i: number) => {
    if (!editable(values[i])) return;
    const rest = values.filter((_, k) => k !== i);
    /* Text already typed becomes a tag first, so it is not lost. */
    const other = typed && !rest.some((v) => same(v, typed)) ? [typed] : [];
    editAt.current = i;
    setText(values[i]);
    setValues([...rest, ...other]);
    setMark(null);
    input.current?.focus();
  };
  const pick = (k: number) => {
    const value = k < found.length ? found[k].value : typed;
    add([value]);
    setText('');
    setAt({ i: -1, keys: false });
    input.current?.focus();
  };

  const split = (value: string, marks: string[]) => value.split(new RegExp(`[${marks.map((m) => m.replace(/[\\\]^-]/g, '\\$&')).join('')}]`));
  const type = (value: string, composing: boolean) => {
    if (full) return;
    setMark(null);
    setAt({ i: -1, keys: false });
    if (!composing && separators.length) {
      const bits = split(value, separators);
      if (bits.length > 1) {
        const last = bits.pop()!;
        const left = add(bits);
        const next = [...left, last.trimStart()].filter(Boolean).join(', ');
        setText(next);
        setOpen(!!next);
        if (next) onSearch?.(next);
        return;
      }
    }
    setText(value);
    setOpen(true);
    onSearch?.(value);
  };
  const paste = (e: ClipboardEvent<HTMLInputElement>) => {
    const clip = e.clipboardData.getData('text');
    const marks = [...separators, '\n', '\r'];
    if (locked || full || split(clip, marks).length < 2) return;
    e.preventDefault();
    const el = e.currentTarget;
    const whole = text.slice(0, el.selectionStart ?? text.length) + clip + text.slice(el.selectionEnd ?? text.length);
    setText(add(split(whole, marks)).join(', '));
    close();
  };

  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    /* While a composing keyboard is at work, keys belong to it. */
    if (e.nativeEvent.isComposing || e.keyCode === 229 || disabled) return;
    const el = e.currentTarget;
    const start = el.selectionStart === 0 && el.selectionEnd === 0;
    if (mark && values[mark.i] !== undefined) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); return markTag(Math.max(0, mark.i - 1), true); }
      if (e.key === 'ArrowRight') { e.preventDefault(); return mark.i + 1 < values.length ? markTag(mark.i + 1, true) : setMark(null); }
      if ((e.key === 'Backspace' || e.key === 'Delete') && !readOnly) {
        e.preventDefault();
        const to = e.key === 'Delete' ? Math.min(mark.i, values.length - 2) : Math.max(0, mark.i - 1);
        setMark(mark.walked && values.length > 1 ? { i: to, walked: true } : null);
        return remove(mark.i);
      }
      if (e.key === 'Enter') { e.preventDefault(); return edit(mark.i); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return setMark(null); }
      if (e.key !== 'Shift') setMark(null);
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (locked || full || !(suggestions !== undefined || onSearch)) return;
      e.preventDefault();
      if (!shown) return setOpen(true);
      if (!lines) return;
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setAt({ i: at.i < 0 ? (step > 0 ? 0 : lines - 1) : (at.i + step + lines) % lines, keys: true });
    } else if (e.key === 'Enter') {
      if (shown && at.keys && at.i >= 0 && at.i < lines) { e.preventDefault(); pick(at.i); }
      else if (typed) { e.preventDefault(); commit(); }
    } else if (e.key === 'Backspace' && !text && values.length && !readOnly) {
      e.preventDefault();
      markTag(values.length - 1, false);
    } else if (e.key === 'ArrowLeft' && start && values.length) {
      e.preventDefault();
      markTag(values.length - 1, true);
    } else if (full && e.key.length === 1 && !e.ctrlKey && !e.metaKey) say(maxText(max));
  };

  const problem = check ? firstProblem(values, check) : undefined;
  const why = error || problem;
  const described = cx(why ? id + '-error' : help != null && id + '-help', max < Infinity && id + '-count') || undefined;
  return (
    <FieldShell {...{ id, label, help, error: why, className, style, classNames, styles, disabled, required }} base="brickory-tag-field">
      <div ref={root} className="brickory-anchor"
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) { commit(); close(); setMark(null); editAt.current = null; } }}>
        <div {...field('control')} data-readonly={readOnly || undefined}
          onClick={(e) => { if (!disabled && !(e.target as HTMLElement).closest('button,input')) input.current?.focus(); }}>
          {values.length > 0 && (
            <span {...s('tags')} role="list" aria-label={tagsLabel}>
              {values.map((v, i) => {
                const t = tagOf(v);
                return (
                  <Tag key={v} {...s('tag')} chosen role="listitem" title={t.label} invalid={!!check?.(v)} invalidLabel={invalidLabel}
                    onRemove={locked ? undefined : () => { setMark(null); remove(i); input.current?.focus(); }} removeLabel={removeLabel(t.label)}
                    data-marked={mark?.i === i || undefined} data-flash={flash === v || undefined}
                    onDoubleClick={(e) => { if (!(e.target as HTMLElement).closest('button')) edit(i); }}>
                    <span className="brickory-tag-field__text">{renderTag ? renderTag(t) : t.label}</span>
                  </Tag>
                );
              })}
            </span>
          )}
          <input
            ref={input} id={id} {...field('input')} role="combobox" autoComplete="off" value={text}
            disabled={disabled} readOnly={readOnly || full} autoFocus={autoFocus}
            aria-expanded={shown} aria-controls={shown ? id + '-list' : undefined} aria-autocomplete="list"
            aria-activedescendant={shown && at.i >= 0 && at.i < lines ? `${id}-o${at.i}` : undefined}
            aria-invalid={why ? true : undefined} aria-required={required || undefined} aria-describedby={described}
            placeholder={values.length ? undefined : placeholder}
            onChange={(e) => type(e.target.value, !!(e.nativeEvent as unknown as { isComposing?: boolean }).isComposing)}
            onCompositionEnd={(e) => type(e.currentTarget.value, false)}
            onPaste={paste} onKeyDown={keys}
          />
        </div>
        {shown && (
          <div ref={list} id={id + '-list'} {...s('list', 'brickory-popup')} role="listbox" aria-label={typeof label === 'string' ? label : tagsLabel} aria-busy={loading || undefined} data-side={place.side} data-wide onPointerDown={(e) => e.preventDefault()}>
            {loading ? <div {...s('empty')}><span className="brickory-spinner" role="status" aria-label={loadingLabel} /></div>
              : !lines ? <div {...s('empty')}>{emptyText(typed)}</div>
                : Array.from({ length: lines }, (_, k) => {
                  const o = found[k];
                  return (
                    <div key={o ? o.value : ' add'} id={`${id}-o${k}`} {...s('option', 'brickory-option')} role="option" aria-selected={at.i === k} data-add={o ? undefined : true} data-active={at.i === k || undefined}
                      onPointerMove={() => { if (at.i !== k) setAt({ i: k, keys: false }); }} onClick={() => pick(k)}>
                      <span>{o ? <>{o.label}{o.note != null && <span className="brickory-tag-field__note">{o.note}</span>}</> : addText(typed)}</span>
                    </div>
                  );
                })}
          </div>
        )}
        {name && values.map((v) => <input key={v} type="hidden" name={name} value={v} />)}
      </div>
      {max < Infinity && <div {...s('count')} id={id + '-count'}>{countText(values.length, max)}</div>}
      <span className="brickory-spoken" aria-live="polite">{said.text && <span key={said.n}>{said.text}</span>}</span>
    </FieldShell>
  );
}
