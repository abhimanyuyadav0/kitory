import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { Icon, cx, parts, useControlled, useProps, type PartProps } from './lib.js';

export type SplitViewPart = 'list' | 'line' | 'details' | 'back';
export interface SplitViewProps extends PartProps<SplitViewPart> {
  /** What the list is, for screen readers. */
  label: string;
  list: ReactNode;
  /** The details of the chosen thing. */
  children?: ReactNode;
  /** Something is chosen. */
  open?: boolean;
  onBack?: () => void;
  backLabel?: string;
  /** Shown in place of the details when nothing is chosen. */
  empty?: ReactNode;
  /** A number of pixels, or any CSS width. */
  listWidth?: number | string;
  defaultListWidth?: number | string;
  onListWidthChange?: (px: number) => void;
  /** Lets people change the width of the list. */
  resizable?: boolean;
  minListWidth?: number;
  maxListWidth?: number;
  /** Below this width of the component, one side shows at a time. */
  narrowBelow?: number;
  side?: 'left' | 'right';
  look?: 'plain' | 'card';
  /** Words for screen readers. */
  detailsLabel?: string;
  lineLabel?: string;
  className?: string;
  style?: CSSProperties;
}

/*
 * A container query cannot read a variable. The usual 720px is in the CSS file; for any other width
 * the same few rules are written here, so the server's page is right at every width before any script runs.
 */
const narrowRules = (n: number) => {
  const at = (part: string, when = '') => `.brickory-split-view__${part}:where([data-narrow="${n}"]${when}>*)`;
  return `@container (width < ${n}px){${at('list')}{flex-basis:100%;max-width:100%}${at('line')}{display:none}${at('details', ':not([data-open])')},${at('list', '[data-open]')}{position:absolute;inset:0;visibility:hidden}`
    + `.brickory-split-view__back:where([data-narrow="${n}"]>*>*){display:flex}`
    + `.brickory-list-item__arrow:where([data-narrow="${n}"]>.brickory-split-view__list *){display:block}}`;
};
const useBrowserEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** A list, and the chosen thing beside it. On a narrow space it shows one of them, with a way back. */
export function SplitView(props: SplitViewProps) {
  const p = useProps('SplitView', props);
  const {
    label, list, children, open = false, onBack, backLabel = 'Back', empty, resizable, minListWidth = 240, maxListWidth = 480,
    narrowBelow = 720, side = 'left', look = 'plain', detailsLabel = 'Details', lineLabel = 'Width of the list', className, style,
  } = p;
  const s = parts<SplitViewPart>('brickory-split-view', p);
  const start = useRef<number | string>(p.listWidth ?? p.defaultListWidth ?? 320);
  const [width, setWidth] = useControlled<number | string>(p.listWidth, p.defaultListWidth ?? 320, p.onListWidthChange as ((w: number | string) => void) | undefined);
  const clamp = (n: number) => Math.round(Math.max(minListWidth, Math.min(maxListWidth, n)));
  const css = typeof width === 'number' ? (resizable ? clamp(width) : width) + 'px' : width;

  const root = useRef<HTMLDivElement>(null);
  const listBox = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLDivElement>(null);
  const pressed = useRef<HTMLElement | null>(null);
  const was = useRef(open);
  /* The line is hidden only when narrow, so the CSS stays the one place that decides. */
  const narrow = () => !!line.current && getComputedStyle(line.current).display === 'none';
  useBrowserEffect(() => {
    if (was.current === open) return;
    was.current = open;
    if (!narrow()) return;
    if (open) details.current?.focus({ preventScroll: true });
    else {
      const to = pressed.current?.isConnected ? pressed.current : listBox.current;
      to?.focus({ preventScroll: true });
    }
  }, [open]);

  /* The width in pixels, for screen readers, when it was given as a CSS value. */
  const [measured, setMeasured] = useState<number>();
  useEffect(() => { if (resizable && listBox.current?.offsetWidth) setMeasured(listBox.current.offsetWidth); }, [resizable, css]);
  const now = typeof width === 'number' ? clamp(width) : measured;

  const drag = useRef<{ x: number; w: number } | null>(null);
  const way = side === 'right' ? -1 : 1;
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !listBox.current) return;
    e.preventDefault();
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, w: listBox.current.offsetWidth };
  };
  const move = (e: PointerEvent) => { if (drag.current) setWidth(clamp(drag.current.w + (e.clientX - drag.current.x) * way)); };
  const up = () => { drag.current = null; };
  const back = () => {
    if (typeof start.current === 'number' || !listBox.current) return setWidth(start.current);
    /* A CSS value: the project is told pixels, so find out what it comes to. */
    if (p.listWidth === undefined) return setWidth(start.current);
    const old = listBox.current.style.flexBasis;
    listBox.current.style.flexBasis = start.current;
    const px = listBox.current.offsetWidth;
    listBox.current.style.flexBasis = old;
    setWidth(px);
  };
  const keys = (e: KeyboardEvent) => {
    const from = listBox.current?.offsetWidth ?? now ?? minListWidth;
    const to = e.key === 'ArrowRight' ? from + 16 * way : e.key === 'ArrowLeft' ? from - 16 * way : e.key === 'Home' ? minListWidth : e.key === 'End' ? maxListWidth : null;
    if (to === null) return;
    e.preventDefault();
    setWidth(clamp(to));
  };

  const listSide = (
    <div key="list" ref={listBox} {...s('list')} role="region" aria-label={label} tabIndex={-1}
      onClickCapture={(e) => { pressed.current = (e.target as HTMLElement).closest<HTMLElement>('button,a[href],[tabindex]:not([tabindex="-1"]),input'); }}>
      {list}
    </div>
  );
  const lineSide = (
    <div key="line" ref={line} {...s('line')} data-resizable={resizable || undefined}
      {...(resizable ? {
        role: 'separator', tabIndex: 0, 'aria-orientation': 'vertical' as const, 'aria-label': lineLabel, 'aria-valuenow': now, 'aria-valuemin': minListWidth, 'aria-valuemax': maxListWidth,
        onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onLostPointerCapture: up, onDoubleClick: back, onKeyDown: keys,
      } : { 'aria-hidden': true })} />
  );
  const detailSide = (
    <div key="details" ref={details} {...s('details')} role="region" aria-label={detailsLabel} tabIndex={-1}>
      {onBack && <button type="button" {...s('back')} onClick={onBack}><Icon name={side === 'right' ? 'chevron-right' : 'chevron-left'} size={18} />{backLabel}</button>}
      {open ? children : <div className="brickory-split-view__empty">{empty}</div>}
    </div>
  );
  return (
    <>
      {narrowBelow !== 720 && <style dangerouslySetInnerHTML={{ __html: narrowRules(Number(narrowBelow)) }} />}
      <div ref={root} className={cx('brickory-split-view', className)} style={{ '--_list-width': css, ...style } as CSSProperties} data-narrow={Number(narrowBelow)} data-open={open || undefined} data-side={side} data-look={look}>
        {side === 'right' ? [detailSide, lineSide, listSide] : [listSide, lineSide, detailSide]}
      </div>
    </>
  );
}
