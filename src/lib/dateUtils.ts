import { addDays, format, getDay, getDaysInMonth, getISOWeek, parseISO, startOfWeek } from 'date-fns';
import { Language } from '../types/journey';
import { DAY_NAMES, MONTH_NAMES } from '../data/i18n';

export const YEAR_2027_START = '2027-01-01';
export const YEAR_2027_END = '2027-12-31';

export function toDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function getTodayKey(): string {
  const now = new Date();
  // App is centered on 2027; current real date is 2027-01-01
  const year = now.getFullYear();
  if (year === 2027) return toDateKey(now);
  return YEAR_2027_START;
}

export function getTomorrowKey(fromKey: string): string {
  return toDateKey(addDays(parseISO(fromKey), 1));
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  return toDateKey(addDays(parseISO(dateKey), deltaDays));
}

export function getDayOfWeek(dateKey: string): number {
  return getDay(parseISO(dateKey)); // 0 = Sunday ... 6 = Saturday
}

export function getWeekDates(dateKey: string, weekStartsOn: 0 | 1 | 6 = 0): string[] {
  const start = startOfWeek(parseISO(dateKey), { weekStartsOn });
  return Array.from({ length: 7 }, (_, i) => toDateKey(addDays(start, i)));
}

export function getWeekKey(dateKey: string): string {
  const date = parseISO(dateKey);
  const weekNum = getISOWeek(date);
  return `2027-W${String(weekNum).padStart(2, '0')}`;
}

export function getAll2027Dates(): string[] {
  const dates: string[] = [];
  let current = parseISO(YEAR_2027_START);
  for (let i = 0; i < 365; i++) {
    dates.push(toDateKey(current));
    current = addDays(current, 1);
  }
  return dates;
}

export function getMonthDates(year: number, monthIndex: number): string[] {
  const count = getDaysInMonth(new Date(year, monthIndex, 1));
  return Array.from({ length: count }, (_, i) => {
    const m = String(monthIndex + 1).padStart(2, '0');
    const d = String(i + 1).padStart(2, '0');
    return `${year}-${m}-${d}`;
  });
}

export function formatDisplayDate(dateKey: string, lang: Language): string {
  const date = parseISO(dateKey);
  const dayName = DAY_NAMES[lang][date.getDay()];
  const monthName = MONTH_NAMES[lang][date.getMonth()];
  const dayNum = date.getDate();
  const year = date.getFullYear();
  if (lang === 'ar') {
    return `${dayName}، ${dayNum} ${monthName} ${year}`;
  }
  return `${dayName}, ${monthName} ${dayNum}, ${year}`;
}

export function formatShortDate(dateKey: string, lang: Language): string {
  const date = parseISO(dateKey);
  const monthName = MONTH_NAMES[lang][date.getMonth()];
  return `${date.getDate()} ${monthName}`;
}

export function sanitizeId(prefix: string): string {
  const clean = `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  return clean.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}
