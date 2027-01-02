import { useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon, InList, cx, parts, useProps, type IconName, type PartProps } from './lib.js';
import { IconButton } from './forms.js';

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];
const clean = (bytes: number) => (bytes > 0 && Number.isFinite(bytes) ? bytes : 0);
/* The unit a size is written in: 999,999 bytes is "1 MB", not "1000 KB". */
const unitFor = (bytes: number) => {
  let u = 0;
  while (u < UNITS.length - 1 && Math.round((bytes / 1000 ** u) * 10) / 10 >= 1000) u++;
  return u;
};
const inUnit = (bytes: number, unit: number) => String(Math.round((bytes / 1000 ** unit) * 10) / 10);
/** 240000 becomes "240 KB". 1 MB is 1,000,000 bytes, with one decimal at most. */
export function formatSize(bytes: number): string {
  const n = clean(bytes);
  const u = unitFor(n);
  return `${inUnit(n, u)} ${UNITS[u]}`;
}

export type FileState = 'waiting' | 'uploading' | 'ready' | 'error';
export interface FileNoteInfo {
  name: string;
  size?: number;
  state: FileState;
  /** 0 to 1, when it is known. */
  progress?: number;
  formatSize: (bytes: number) => string;
}
function defaultNote({ size, state, progress, formatSize: format }: FileNoteInfo): string {
  const total = size === undefined ? '' : format(size);
  if (state === 'waiting') return total ? `${total}, waiting` : 'Waiting';
  if (state === 'uploading') {
    if (progress === undefined) return total ? `${total}, uploading` : 'Uploading';
    if (size === undefined) return `${Math.round(progress * 100)}%`;
    const done = size * progress;
    if (format !== formatSize) return `${format(done)} of ${total}`;
    return `${inUnit(clean(done), unitFor(clean(size)))} of ${total}`;
  }
  return total;
}

const PICTURES = /\.(png|jpe?g|gif|webp|avif|svg|bmp|heic|tiff?)$/i;
const WORDS = /\.(pdf|txt|md|rtf|docx?|odt|csv|log)$/i;
const iconFor = (name: string): IconName => (PICTURES.test(name) ? 'image' : WORDS.test(name) ? 'file-text' : 'file');
/* The name in two: the start is cut with "…" when there is no room, and the ending stays. */
const cut = (name: string) => {
  const ext = /\.[^.\s]{1,10}$/.exec(name)?.[0];
  const at = name.length - (ext && ext.length < name.length ? ext.length : Math.min(6, Math.floor(name.length / 2)));
  return [name.slice(0, at), name.slice(at)];
};

export type FileItemPart = 'icon' | 'words' | 'name' | 'note' | 'buttons' | 'track' | 'bar';
export interface FileItemProps extends PartProps<FileItemPart> {
  name: string;
  /** In bytes. */
  size?: number;
  state?: FileState;
  /** 0 to 1. Leave it out when the amount is not known. */
  progress?: number;
  /** Makes the item red and takes the place of the note. */
  error?: string;
  onRemove?: () => void;
  onRetry?: () => void;
  onSave?: () => void;
  /** Makes the save button a real link. */
  href?: string;
  /** Opens the file. The name becomes a button. */
  onPress?: () => void;
  /** A small picture in place of the icon. */
  preview?: string;
  icon?: ReactNode;
  /** Takes the place of the size text. */
  note?: ReactNode;
  formatSize?: (bytes: number) => string;
  noteText?: (info: FileNoteInfo) => ReactNode;
  removeLabel?: (name: string) => string;
  retryLabel?: (name: string) => string;
  saveLabel?: (name: string) => string;
  /** Said when the file becomes ready. */
  readyText?: (name: string) => string;
  /** Used when `state` is "error" and there is no `error` text. */
  errorText?: string;
  className?: string;
  style?: CSSProperties;
}

/** One file, with its name, size and progress. It only shows things: your project does the uploading. */
export function FileItem(props: FileItemProps) {
  const p = useProps('FileItem', props);
  const {
    name, size, progress, error, onRemove, onRetry, onSave, href, onPress, preview, icon, note, noteText = defaultNote,
    removeLabel = (n: string) => `Remove ${n}`, retryLabel = (n: string) => `Try ${n} again`, saveLabel = (n: string) => `Save ${n}`,
    readyText = (n: string) => `${n} ready`, errorText = 'Something went wrong', className, style,
  } = p;
  const s = parts<FileItemPart>('brickory-file-item', p);
  const listed = useContext(InList);
  const state: FileState = error ? 'error' : p.state ?? 'ready';
  const wrong = state === 'error';
  const why = wrong ? error || errorText : undefined;
  const known = progress === undefined || Number.isNaN(progress) ? undefined : Math.max(0, Math.min(1, progress));
  const text = why ?? note ?? noteText({ name, size, state, progress: known, formatSize: p.formatSize ?? formatSize });
  const [head, tail] = cut(name);

  /* Only changes are said, never what was already there, and never each percent. */
  const [said, setSaid] = useState('');
  const before = useRef({ state, why });
  useEffect(() => {
    const old = before.current;
    if (old.state === state && old.why === why) return;
    before.current = { state, why };
    setSaid(why ? `${name}: ${why}` : state === 'ready' ? readyText(name) : '');
  });

  const [noPicture, setNoPicture] = useState<string>();
  const shownName = (
    <>
      <span className="brickory-spoken">{name}</span>
      <span className="brickory-file-item__cut" aria-hidden><span className="brickory-file-item__head">{head}</span><span className="brickory-file-item__tail">{tail}</span></span>
    </>
  );
  const item = (
    <div className={cx('brickory-file-item', className)} style={style} data-state={state} data-invalid={wrong || undefined} data-listed={listed || undefined}>
      <div className="brickory-file-item__line">
        <span {...s('icon')} aria-hidden>
          {preview && noPicture !== preview ? <img src={preview} alt="" onError={() => setNoPicture(preview)} /> : icon ?? <Icon name={iconFor(name)} />}
        </span>
        <span {...s('words')}>
          {onPress
            ? <button type="button" {...s('name')} title={name} aria-label={name} onClick={onPress}>{shownName}</button>
            : <span {...s('name')} title={name}>{shownName}</span>}
          {text != null && text !== '' && <span {...s('note')}>{text}</span>}
        </span>
        {(onRetry || onSave || href || onRemove) && (
          <span {...s('buttons')}>
            {onRetry && <IconButton size="small" label={retryLabel(name)} onClick={onRetry}><Icon name="refresh-cw" size={16} /></IconButton>}
            {(onSave || href) && <IconButton size="small" label={saveLabel(name)} href={href} {...(href ? { download: name } : {})} onClick={onSave}><Icon name="download" size={16} /></IconButton>}
            {onRemove && <IconButton size="small" label={removeLabel(name)} onClick={onRemove}><Icon name="x" size={16} /></IconButton>}
          </span>
        )}
      </div>
      {state === 'uploading' && (
        <div {...s('track')} role="progressbar" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={known === undefined ? undefined : Math.round(known * 100)} data-unknown={known === undefined || undefined}>
          <div {...s('bar')} style={{ ...(known === undefined ? undefined : { width: known * 100 + '%' }), ...p.styles?.bar }} />
        </div>
      )}
      <span className="brickory-spoken" aria-live="polite">{said}</span>
    </div>
  );
  return listed ? <li className="brickory-list__row">{item}</li> : item;
}
