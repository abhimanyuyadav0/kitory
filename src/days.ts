/* Sums with "2027-01-14" days. Used inside the package only. */
import { fromISO, toISO } from './dates.js';

export const addDays = (iso: string, n: number) => {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
const number = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};
/** Days from `a` to `b`. */
export const daysBetween = (a: string, b: string) => number(b) - number(a);
export const addMonths = (month: string, n: number) => {
  const d = fromISO(month + '-01');
  d.setMonth(d.getMonth() + n);
  return toISO(d).slice(0, 7);
};
export const monthLength = (month: string) => {
  const d = fromISO(month + '-01');
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
};
/** The first day of the week that holds `iso`. 0 is Sunday, 1 is Monday. */
export const weekStartOf = (iso: string, weekStart: number) => addDays(iso, -((fromISO(iso).getDay() - weekStart + 7) % 7));
