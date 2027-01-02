import {
  forwardRef, useEffect, useImperativeHandle, useRef, useState,
  type ButtonHTMLAttributes, type CSSProperties, type ElementType, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes,
} from 'react';
import { Icon, cx, parts, useControlled, useDismiss, useFieldId, usePlacement, useProps, type AsProp, type PartProps } from './lib.js';

export type Size = 'small' | 'medium' | 'large';
export type ButtonKind = 'primary' | 'secondary' | 'soft' | 'quiet' | 'danger';

/* ---------- Button ---------- */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, PartProps<'label' | 'start' | 'end' | 'spinner'>, AsProp {
  kind?: ButtonKind;
  size?: Size;
  /** Icon or anything else before the label. */
  start?: ReactNode;
  end?: ReactNode;
  /** Shows a spinner and stops presses, without changing the width. */
  loading?: boolean;
  fullWidth?: boolean;
  /** Turns the button into a link. Use `as` for a router link. */
  href?: string;
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(props, ref) {
  const { kind = 'primary', size = 'medium', start, end, loading, fullWidth, as, classNames, styles, className, children, disabled, type, onClick, ...rest } = useProps('Button', props);
  const s = parts('brickory-button', { classNames, styles });
  const El: ElementType = as ?? (rest.href ? 'a' : 'button');
  const off = disabled || loading;
  const native = El === 'button';
  return (
    <El
      ref={ref}
      className={cx('brickory-button', className)}
      data-kind={kind}
      data-size={size}
      data-loading={loading || undefined}
      data-full={fullWidth || undefined}
      aria-busy={loading || undefined}
      {...(native ? { type: type ?? 'button', disabled: off } : { 'aria-disabled': off || undefined, tabIndex: off ? -1 : undefined })}
      onClick={off ? (e: React.MouseEvent) => e.preventDefault() : onClick}
      {...rest}
    >
      {loading && <span {...s('spinner', 'brickory-spinner')} aria-hidden />}
      {start != null && <span {...s('start')}>{start}</span>}
      <span {...s('label')}>{children}</span>
      {end != null && <span {...s('end')}>{end}</span>}
    </El>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, AsProp {
  /** The spoken name. Needed, because there is no visible text. */
  label: string;
  kind?: ButtonKind;
  size?: Size;
  href?: string;
}
export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(props, ref) {
  const { label, kind = 'quiet', size = 'medium', as, className, children, type, ...rest } = useProps('IconButton', props);
  const El: ElementType = as ?? (rest.href ? 'a' : 'button');
  return (
    <El ref={ref} className={cx('brickory-button brickory-icon-button', className)} data-kind={kind} data-size={size} aria-label={label} title={label} {...(El === 'button' ? { type: type ?? 'button' } : {})} {...rest}>
      {children}
    </El>
  );
});

/* ---------- Field shell ---------- */
export type FieldPart = 'label' | 'control' | 'input' | 'start' | 'end' | 'help' | 'error';
export interface FieldProps<P extends string = FieldPart> extends PartProps<P> {
  label?: ReactNode;
  help?: ReactNode;
  /** Shows the field as wrong and says why. */
  error?: ReactNode;
}
const describe = (id: string, help: ReactNode, error: ReactNode, own?: string) =>
  cx(own, error ? id + '-error' : null, help && !error ? id + '-help' : null) || undefined;

interface ShellProps extends FieldProps<any> {
  id: string;
  base?: string;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
  required?: boolean;
  labelId?: string;
  /** Use a plain element when the control is not a single input. */
  labelAs?: 'label' | 'span';
  children: ReactNode;
}
export function FieldShell({ id, base, label, help, error, className, style, disabled, required, labelId, labelAs: L = 'label', children, classNames, styles }: ShellProps) {
  const s = parts<FieldPart>('brickory-field', { classNames, styles });
  return (
    <div className={cx('brickory-field', base, className)} style={style} data-disabled={disabled || undefined} data-error={error ? true : undefined}>
      {label != null && (
        <L {...s('label')} id={labelId} {...(L === 'label' ? { htmlFor: id } : {})}>
          {label}
          {required && <span className="brickory-field__required" aria-hidden> *</span>}
        </L>
      )}
      {children}
      {error ? (
        <div {...s('error')} id={id + '-error'} role="alert"><Icon name="circle-alert" size={16} />{error}</div>
      ) : help != null ? (
        <div {...s('help')} id={id + '-help'}>{help}</div>
      ) : null}
    </div>
  );
}

/* ---------- Text field ---------- */
export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>, FieldProps {
  size?: Size;
  start?: ReactNode;
  end?: ReactNode;
}
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(props, ref) {
  const { label, help, error, start, end, size = 'medium', id: given, className, style, classNames, styles, ...rest } = useProps('TextField', props);
  const id = useFieldId(given);
  const s = parts<FieldPart>('brickory-field', { classNames, styles });
  return (
    <FieldShell {...{ id, label, help, error, className, style, classNames, styles }} base="brickory-text-field" disabled={rest.disabled} required={rest.required}>
      <div {...s('control')} data-size={size}>
        {start != null && <span {...s('start')}>{start}</span>}
        <input ref={ref} id={id} {...s('input')} aria-invalid={error ? true : undefined} {...rest} aria-describedby={describe(id, help, error, rest['aria-describedby'])} />
        {end != null && <span {...s('end')}>{end}</span>}
      </div>
    </FieldShell>
  );
});

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, FieldProps {}
export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(props, ref) {
  const { label, help, error, id: given, className, style, classNames, styles, rows = 4, ...rest } = useProps('TextArea', props);
  const id = useFieldId(given);
  const s = parts<FieldPart>('brickory-field', { classNames, styles });
  return (
    <FieldShell {...{ id, label, help, error, className, style, classNames, styles }} base="brickory-text-area" disabled={rest.disabled} required={rest.required}>
      <div {...s('control')}>
        <textarea ref={ref} id={id} rows={rows} {...s('input')} aria-invalid={error ? true : undefined} {...rest} aria-describedby={describe(id, help, error, rest['aria-describedby'])} />
      </div>
    </FieldShell>
  );
});

/* ---------- Password ---------- */
export interface PasswordFieldProps extends Omit<TextFieldProps, 'type' | 'end'> {
  /** 0 to 4. Shows a strength bar when set. */
  strength?: number;
  strengthText?: ReactNode;
  showLabel?: string;
  hideLabel?: string;
}
export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(props, ref) {
  const { strength, strengthText, showLabel = 'Show password', hideLabel = 'Hide password', className, ...rest } = useProps('PasswordField', props);
  const [shown, setShown] = useState(false);
  return (
    <div className={cx('brickory-password-field', className)}>
      <TextField
        ref={ref}
        autoComplete="current-password"
        {...rest}
        type={shown ? 'text' : 'password'}
        end={<IconButton size="small" label={shown ? hideLabel : showLabel} aria-pressed={shown} disabled={rest.disabled} onClick={() => setShown(!shown)}><Icon name={shown ? 'eye-off' : 'eye'} /></IconButton>}
      />
      {strength !== undefined && (
        <div className="brickory-password-field__strength" data-strength={strength}>
          <div className="brickory-password-field__bars" aria-hidden>{[1, 2, 3, 4].map((n) => <span key={n} data-on={strength >= n || undefined} />)}</div>
          {strengthText != null && <div className="brickory-password-field__text" aria-live="polite">{strengthText}</div>}
        </div>
      )}
    </div>
  );
});

/* ---------- Number ---------- */
export interface NumberFieldProps extends Omit<TextFieldProps, 'type' | 'value' | 'defaultValue' | 'onChange' | 'start' | 'end' | 'min' | 'max' | 'step'> {
  value?: number | null;
  defaultValue?: number | null;
  onChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  lessLabel?: string;
  moreLabel?: string;
}
export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(function NumberField(props, ref) {
  const { value, defaultValue = null, onChange, min = -Infinity, max = Infinity, step = 1, lessLabel = 'Less', moreLabel = 'More', className, onBlur, onKeyDown, ...rest } = useProps('NumberField', props);
  const [v, setV] = useControlled<number | null>(value, defaultValue, onChange);
  const [text, setText] = useState<string | null>(null);
  const fix = (n: number) => Math.min(max, Math.max(min, Number(n.toFixed(10))));
  const go = (d: number) => { setText(null); setV(fix((v ?? (min > -Infinity && min > 0 ? min - d * step : 0)) + d * step)); };
  const done = () => {
    if (text === null) return;
    const n = parseFloat(text.replace(/,/g, ''));
    setV(Number.isNaN(n) ? null : fix(n));
    setText(null);
  };
  return (
    <TextField
      ref={ref}
      inputMode="decimal"
      role="spinbutton"
      aria-valuenow={v ?? undefined}
      aria-valuemin={min > -Infinity ? min : undefined}
      aria-valuemax={max < Infinity ? max : undefined}
      {...rest}
      className={cx('brickory-number-field', className)}
      value={text ?? (v === null ? '' : String(v))}
      onChange={(e) => setText(e.target.value)}
      onBlur={(e) => { done(); onBlur?.(e); }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp') { e.preventDefault(); go(1); }
        if (e.key === 'ArrowDown') { e.preventDefault(); go(-1); }
        if (e.key === 'Enter') done();
        onKeyDown?.(e);
      }}
      start={<IconButton size="small" label={lessLabel} tabIndex={-1} disabled={rest.disabled || (v !== null && v <= min)} onClick={() => go(-1)}><Icon name="minus" /></IconButton>}
      end={<IconButton size="small" label={moreLabel} tabIndex={-1} disabled={rest.disabled || (v !== null && v >= max)} onClick={() => go(1)}><Icon name="plus" /></IconButton>}
    />
  );
});

/* ---------- Select ---------- */
export interface Choice {
  value: string;
  label: string;
  disabled?: boolean;
}
export type Choices = (string | Choice)[];
export const asChoices = (o: Choices): Choice[] => o.map((c) => (typeof c === 'string' ? { value: c, label: c } : c));

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'multiple'>, FieldProps {
  size?: Size;
  options?: Choices;
  /** Shown before anything is chosen. */
  placeholder?: string;
}
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(props, ref) {
  const { label, help, error, options, placeholder, size = 'medium', id: given, className, style, classNames, styles, children, ...rest } = useProps('Select', props);
  const id = useFieldId(given);
  const s = parts<FieldPart>('brickory-field', { classNames, styles });
  const free = rest.value === undefined && rest.defaultValue === undefined;
  return (
    <FieldShell {...{ id, label, help, error, className, style, classNames, styles }} base="brickory-select" disabled={rest.disabled} required={rest.required}>
      <div {...s('control')} data-size={size}>
        <select ref={ref} id={id} {...s('input')} aria-invalid={error ? true : undefined} {...(free && placeholder ? { defaultValue: '' } : {})} {...rest} aria-describedby={describe(id, help, error, rest['aria-describedby'])}>
          {placeholder && <option value="" disabled>{placeholder}</option>}
          {options ? asChoices(options).map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>) : children}
        </select>
        <span {...s('end')}><Icon name="chevron-down" /></span>
      </div>
    </FieldShell>
  );
});

/* ---------- Search select ---------- */
export interface SearchSelectProps extends FieldProps<FieldPart | 'list' | 'option' | 'tag' | 'empty'> {
  options: Choices;
  /** Choose more than one. `value` is then a list. */
  multiple?: boolean;
  value?: string | string[] | null;
  defaultValue?: string | string[] | null;
  onChange?: (value: any) => void;
  /** For lists from a server: called while someone types. Turns off built-in filtering. */
  onSearch?: (text: string) => void;
  loading?: boolean;
  placeholder?: string;
  emptyText?: (text: string) => ReactNode;
  clearLabel?: string;
  removeLabel?: (label: string) => string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  name?: string;
  className?: string;
  style?: CSSProperties;
}
export function SearchSelect(props: SearchSelectProps) {
  const {
    options, multiple, value, defaultValue, onChange, onSearch, loading, placeholder, emptyText = (t: string) => `Nothing matches “${t}”`, clearLabel = 'Clear',
    removeLabel = (l: string) => `Remove ${l}`, disabled, required, id: given, name, label, help, error, className, style, classNames, styles,
  } = useProps('SearchSelect', props);
  const id = useFieldId(given);
  const s = parts<FieldPart | 'list' | 'option' | 'tag' | 'empty'>('brickory-field', { classNames, styles });
  const all = asChoices(options);
  const [v, setV] = useControlled<string | string[] | null>(value, defaultValue ?? (multiple ? [] : null), onChange);
  const chosen = Array.isArray(v) ? v : v ? [v] : [];
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const place = usePlacement(open, root, list);
  const close = () => { setOpen(false); setText(''); };
  useDismiss(open, [root, list], close);
  const seen = onSearch || !text ? all : all.filter((o) => o.label.toLowerCase().includes(text.toLowerCase()));
  const named = (val: string) => all.find((o) => o.value === val)?.label ?? val;
  const pick = (o: Choice) => {
    if (o.disabled) return;
    if (multiple) {
      setV(chosen.includes(o.value) ? chosen.filter((c) => c !== o.value) : [...chosen, o.value]);
      setText('');
    } else {
      setV(o.value);
      close();
    }
    input.current?.focus();
  };
  useEffect(() => { list.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' }); }, [at, open]);
  return (
    <FieldShell {...{ id, label, help, error, className, style, classNames, styles, disabled, required }} base="brickory-search-select">
      <div ref={root} className="brickory-anchor">
        <div {...s('control')} data-multiple={multiple || undefined} onClick={() => !disabled && input.current?.focus()}>
          {multiple && chosen.map((c) => (
            <span key={c} {...s('tag', 'brickory-tag')} data-chosen>
              {named(c)}
              <button type="button" className="brickory-tag__remove" aria-label={removeLabel(named(c))} disabled={disabled} onClick={(e) => { e.stopPropagation(); setV(chosen.filter((x) => x !== c)); }}><Icon name="x" size={14} /></button>
            </span>
          ))}
          <input
            ref={input} id={id} {...s('input')} role="combobox" autoComplete="off" disabled={disabled}
            aria-expanded={open} aria-controls={id + '-list'} aria-autocomplete="list" aria-invalid={error ? true : undefined}
            aria-activedescendant={open && seen[at] ? `${id}-o${at}` : undefined} aria-describedby={describe(id, help, error)} aria-required={required || undefined}
            placeholder={multiple && chosen.length ? undefined : placeholder}
            value={open ? text : multiple ? '' : chosen[0] ? named(chosen[0]) : ''}
            onChange={(e) => { setText(e.target.value); setOpen(true); setAt(0); onSearch?.(e.target.value); }}
            onClick={() => { setOpen(true); setAt(Math.max(0, all.findIndex((o) => o.value === chosen[0]))); }}
            onBlur={(e) => { if (!list.current?.contains(e.relatedTarget as Node)) close(); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (!open) return setOpen(true);
                setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + seen.length) % Math.max(1, seen.length));
              } else if (e.key === 'Enter' && open) { e.preventDefault(); if (seen[at]) pick(seen[at]); }
              else if (e.key === 'Backspace' && multiple && !text && chosen.length) setV(chosen.slice(0, -1));
            }}
          />
          {!multiple && chosen[0] && !disabled ? (
            <IconButton size="small" label={clearLabel} tabIndex={-1} onClick={(e) => { e.stopPropagation(); setV(null); }}><Icon name="x" /></IconButton>
          ) : (
            <span {...s('end')}><Icon name="chevron-down" /></span>
          )}
        </div>
        {open && (
          <div ref={list} id={id + '-list'} {...s('list', 'brickory-popup')} role="listbox" aria-multiselectable={multiple || undefined} aria-busy={loading || undefined} data-side={place.side} data-wide onPointerDown={(e) => e.preventDefault()}>
            {loading ? <div {...s('empty')}><span className="brickory-spinner" /></div>
              : seen.length ? seen.map((o, i) => (
                <div key={o.value} id={`${id}-o${i}`} {...s('option', 'brickory-option')} role="option" aria-selected={chosen.includes(o.value)} aria-disabled={o.disabled || undefined} data-active={i === at || undefined} onPointerMove={() => setAt(i)} onClick={() => pick(o)}>
                  <span>{o.label}</span>{chosen.includes(o.value) && <Icon name="check" />}
                </div>
              )) : <div {...s('empty')}>{emptyText(text)}</div>}
          </div>
        )}
        {name && (multiple ? chosen : [chosen[0] ?? '']).map((c) => <input key={c} type="hidden" name={name} value={c} />)}
      </div>
    </FieldShell>
  );
}

/* ---------- Checkbox, Radio, Switch ---------- */
type CheckBase = Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'> & PartProps<'input' | 'text' | 'label' | 'help'> & { label?: ReactNode; help?: ReactNode };
export interface CheckboxProps extends CheckBase {
  /** Some, but not all, items inside are chosen. */
  mixed?: boolean;
}
const useCheck = (base: string, p: CheckBase) => {
  const { label, help, className, style, classNames, styles, ...rest } = p;
  const s = parts<'input' | 'text' | 'label' | 'help'>('brickory-check', { classNames, styles });
  return {
    s, rest,
    wrap: (input: ReactNode) => (
      <label className={cx('brickory-check', base, className)} style={style} data-disabled={rest.disabled || undefined}>
        {input}
        {(label != null || help != null) && <span {...s('text')}>{label != null && <span {...s('label')}>{label}</span>}{help != null && <span {...s('help')}>{help}</span>}</span>}
      </label>
    ),
  };
};
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(props, ref) {
  const { mixed, ...p } = useProps('Checkbox', props);
  const { s, rest, wrap } = useCheck('brickory-checkbox', p);
  const own = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => own.current!);
  useEffect(() => { if (own.current) own.current.indeterminate = !!mixed; }, [mixed]);
  return wrap(<input ref={own} type="checkbox" {...s('input')} {...rest} />);
});
export const Radio = forwardRef<HTMLInputElement, CheckBase>(function Radio(props, ref) {
  const { s, rest, wrap } = useCheck('brickory-radio', useProps('Radio', props));
  return wrap(<input ref={ref} type="radio" {...s('input')} {...rest} />);
});
export type RadioProps = CheckBase;
export const Switch = forwardRef<HTMLInputElement, CheckBase>(function Switch(props, ref) {
  const { s, rest, wrap } = useCheck('brickory-switch', useProps('Switch', props));
  return wrap(<input ref={ref} type="checkbox" role="switch" {...s('input')} {...rest} />);
});
export type SwitchProps = CheckBase;

export interface RadioGroupProps extends FieldProps<'label' | 'group' | 'help' | 'error'> {
  options: (string | (Choice & { help?: ReactNode }))[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  name?: string;
  /** Side by side instead of one below the other. */
  row?: boolean;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function RadioGroup(props: RadioGroupProps) {
  const { options, value, defaultValue = '', onChange, name, row, disabled, required, label, help, error, className, style, classNames, styles } = useProps('RadioGroup', props);
  const id = useFieldId();
  const [v, setV] = useControlled(value, defaultValue, onChange);
  return (
    <FieldShell {...{ id, label, help, error, className, style, classNames, styles, disabled, required }} base="brickory-radio-group" labelAs="span" labelId={id + '-label'}>
      <div className={cx('brickory-radio-group__items', classNames?.group)} style={styles?.group} role="radiogroup" aria-labelledby={id + '-label'} aria-describedby={describe(id, help, error)} data-row={row || undefined}>
        {options.map((o) => {
          const c = typeof o === 'string' ? { value: o, label: o } : o;
          return <Radio key={c.value} name={name ?? id} value={c.value} label={c.label} help={'help' in c ? c.help : undefined} disabled={disabled || ('disabled' in c && c.disabled)} checked={v === c.value} onChange={() => setV(c.value)} />;
        })}
      </div>
    </FieldShell>
  );
}

/* ---------- Code input ---------- */
export interface CodeInputProps extends FieldProps<'label' | 'digit' | 'help' | 'error'> {
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (code: string) => void;
  /** Called once all digits are filled. */
  onComplete?: (code: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  digitLabel?: (n: number, of: number) => string;
  className?: string;
  style?: CSSProperties;
}
export function CodeInput(props: CodeInputProps) {
  const { length = 6, value, defaultValue = '', onChange, onComplete, disabled, autoFocus, digitLabel = (n: number, of: number) => `Digit ${n} of ${of}`, label, help, error, className, style, classNames, styles } = useProps('CodeInput', props);
  const id = useFieldId();
  const [v, setV] = useControlled(value, defaultValue, onChange);
  const box = useRef<HTMLDivElement>(null);
  const focus = (i: number) => box.current?.querySelectorAll('input')[Math.max(0, Math.min(length - 1, i))]?.focus();
  const put = (i: number, raw: string) => {
    const digits = raw.replace(/\D/g, '');
    if (!digits) return;
    const next = (v.slice(0, i) + digits + v.slice(i + digits.length)).slice(0, length);
    setV(next);
    focus(Math.min(i, v.length) + digits.length);
    if (next.length === length) onComplete?.(next);
  };
  return (
    <FieldShell {...{ id: id + '-0', label, help, error, className, style, classNames, styles, disabled }} base="brickory-code-input">
      <div ref={box} className="brickory-code-input__digits" role="group">
        {Array.from({ length }, (_, i) => (
          <input key={i} id={`${id}-${i}`} className={cx('brickory-code-input__digit', classNames?.digit)} style={styles?.digit} inputMode="numeric" autoComplete={i ? 'off' : 'one-time-code'} aria-label={digitLabel(i + 1, length)} aria-invalid={error ? true : undefined} disabled={disabled} autoFocus={autoFocus && i === 0} value={v[i] ?? ''}
            onFocus={(e) => e.target.select()}
            onChange={(e) => put(i, v[i] && e.target.value.length === 2 ? e.target.value.replace(v[i], '') || v[i] : e.target.value)}
            onPaste={(e) => { e.preventDefault(); put(0, e.clipboardData.getData('text')); }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace') { e.preventDefault(); const k = v[i] ? i : i - 1; setV(v.slice(0, Math.max(0, k)) + v.slice(k + 1)); focus(k); }
              if (e.key === 'ArrowLeft') { e.preventDefault(); focus(i - 1); }
              if (e.key === 'ArrowRight') { e.preventDefault(); focus(i + 1); }
            }} />
        ))}
      </div>
    </FieldShell>
  );
}

/* ---------- Slider ---------- */
export interface SliderProps extends FieldProps<'label' | 'top' | 'value' | 'track' | 'input' | 'help' | 'error'> {
  /** One number, or two for a range. */
  value?: number | [number, number];
  defaultValue?: number | [number, number];
  onChange?: (value: any) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (n: number) => string;
  fromLabel?: string;
  toLabel?: string;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}
export function Slider(props: SliderProps) {
  const { value, min = 0, max = 100, defaultValue = min, onChange, step = 1, format = String, fromLabel = 'From', toLabel = 'To', disabled, label, help, error, className, style, classNames, styles } = useProps('Slider', props);
  const id = useFieldId();
  const [v, setV] = useControlled<number | [number, number]>(value, defaultValue, onChange);
  const s = parts<'top' | 'value' | 'track' | 'input'>('brickory-slider', { classNames, styles });
  const range = Array.isArray(v);
  const [a, b] = range ? v : [min, v as number];
  const pct = (n: number) => ((n - min) / (max - min || 1)) * 100 + '%';
  const common = { type: 'range', min, max, step, disabled } as const;
  return (
    <FieldShell {...{ id, help, error, className, style, classNames, styles, disabled } as ShellProps} base="brickory-slider">
      <div {...s('top')}>
        {label != null && <label className={cx('brickory-field__label', classNames?.label)} style={styles?.label} htmlFor={id} id={id + '-label'}>{label}</label>}
        <output {...s('value')} htmlFor={id}>{range ? `${format(a)} – ${format(b)}` : format(b)}</output>
      </div>
      <div {...s('track')} style={{ '--_from': range ? pct(a) : '0%', '--_to': pct(b), ...styles?.track } as CSSProperties} data-range={range || undefined}>
        {range && <input {...common} {...s('input')} id={id} value={a} aria-label={fromLabel} aria-valuetext={format(a)} onChange={(e) => setV([Math.min(+e.target.value, b), b])} />}
        <input {...common} {...s('input')} id={range ? id + '-b' : id} value={b} aria-label={range ? toLabel : undefined} aria-valuetext={format(b)} onChange={(e) => setV(range ? [a, Math.max(+e.target.value, a)] : +e.target.value)} />
      </div>
    </FieldShell>
  );
}

/* ---------- File upload ---------- */
export interface FileUploadProps extends PartProps<'icon' | 'title' | 'hint' | 'input'> {
  title?: ReactNode;
  dropTitle?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  /** Largest size in bytes. Larger files go to `onReject`. */
  maxSize?: number;
  onFiles?: (files: File[]) => void;
  onReject?: (files: File[]) => void;
  name?: string;
  className?: string;
  style?: CSSProperties;
}
export function FileUpload(props: FileUploadProps) {
  const { title = 'Choose a file or drop it here', dropTitle = 'Drop it here', hint, error, accept, multiple, disabled, maxSize = Infinity, onFiles, onReject, name, className, style, classNames, styles } = useProps('FileUpload', props);
  const s = parts<'icon' | 'title' | 'hint' | 'input'>('brickory-file-upload', { classNames, styles });
  const [over, setOver] = useState(false);
  const id = useFieldId();
  const take = (l: FileList | null) => {
    const f = Array.from(l ?? []).slice(0, multiple ? undefined : 1);
    const ok = f.filter((x) => x.size <= maxSize);
    const no = f.filter((x) => x.size > maxSize);
    if (ok.length) onFiles?.(ok);
    if (no.length) onReject?.(no);
  };
  return (
    <label className={cx('brickory-file-upload', className)} style={style} data-over={over || undefined} data-error={error ? true : undefined} data-disabled={disabled || undefined}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!disabled) take(e.dataTransfer.files); }}>
      <input {...s('input')} type="file" {...{ accept, multiple, disabled, name }} aria-describedby={id} onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
      <span {...s('icon')}><Icon name={error ? 'circle-alert' : 'upload'} /></span>
      <span {...s('title')}>{error ?? (over ? dropTitle : title)}</span>
      {hint != null && <span {...s('hint')} id={id}>{hint}</span>}
    </label>
  );
}

/* ---------- Tag ---------- */
export interface TagProps extends Omit<ButtonHTMLAttributes<HTMLElement>, 'onSelect'> {
  chosen?: boolean;
  /** Makes the tag a filter that can be pressed. */
  onPress?: () => void;
  onRemove?: () => void;
  removeLabel?: string;
  /** Shows the tag as wrong. Say why in words near it too. */
  invalid?: boolean;
  /** Said by screen readers after a wrong tag. */
  invalidLabel?: string;
}
export function Tag(props: TagProps) {
  const { chosen, onPress, onRemove, removeLabel = 'Remove', invalid, invalidLabel = 'Problem', className, children, ...rest } = useProps('Tag', props);
  const words = invalid ? <>{children}<span className="brickory-spoken">, {invalidLabel}</span></> : children;
  const El = (onPress ? 'button' : 'span') as ElementType;
  return (
    <span className={cx('brickory-tag', className)} data-chosen={chosen || undefined} data-invalid={invalid || undefined} {...rest}>
      {onPress ? <El type="button" className="brickory-tag__press" aria-pressed={!!chosen} onClick={onPress}>{words}</El> : words}
      {onRemove && <button type="button" className="brickory-tag__remove" aria-label={`${removeLabel}${typeof children === 'string' ? ' ' + children : ''}`} onClick={onRemove}><Icon name="x" size={14} /></button>}
    </span>
  );
}
