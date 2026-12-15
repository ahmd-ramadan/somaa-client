import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

/**
 * The platform's reference clock is Saudi time (Asia/Riyadh, UTC+3, no DST).
 * Dates are stored as real instants (UTC); everything a person types, sees, filters,
 * groups or exports goes through these helpers so it means Riyadh wall-clock time,
 * whatever the timezone of the browser.
 */
export const KSA_TZ = 'Asia/Riyadh';

type DateLike = Date | string | number;

const toDate = (d: DateLike): Date => (d instanceof Date ? d : new Date(d));
const isValid = (d: Date) => !Number.isNaN(d.getTime());

/** Instant → "yyyy-MM-ddTHH:mm" in Riyadh time (the value a datetime-local input holds). */
export const toKsaWall = (d: DateLike | null | undefined): string => {
    if (d === null || d === undefined || d === '') return '';
    const date = toDate(d);
    return isValid(date) ? formatInTimeZone(date, KSA_TZ, "yyyy-MM-dd'T'HH:mm") : '';
};

/** "yyyy-MM-ddTHH:mm" or "yyyy-MM-dd" typed as Riyadh time → the real instant. */
export const fromKsaWall = (wall: string): Date | undefined => {
    if (!wall) return undefined;
    const full = /^\d{4}-\d{2}-\d{2}$/.test(wall) ? `${wall}T00:00` : wall;
    const date = fromZonedTime(full, KSA_TZ);
    return isValid(date) ? date : undefined;
};

/** Date → URL-safe query value. Never put a raw Date in a URL: the "+" of "GMT+0300" arrives as a space and shifts the time. */
export const toQueryDate = (d: DateLike): string => toDate(d).toISOString();

/** Last millisecond of the minute, so a range ending at 23:59 includes 23:59:30. */
export const endOfMinute = (d: Date): Date => new Date(Math.floor(d.getTime() / 60_000) * 60_000 + 59_999);

/** "yyyy-MM-dd" of the Riyadh calendar day an instant falls on. */
export const ksaDayKey = (d: DateLike): string => {
    const date = toDate(d);
    return isValid(date) ? formatInTimeZone(date, KSA_TZ, 'yyyy-MM-dd') : '';
};

/** Start (00:00:00.000) and end (23:59:59.999) of the Riyadh day containing `d` (default: now). */
export const ksaDayRange = (d: DateLike = new Date()): { start: Date; end: Date } => {
    const key = ksaDayKey(d);
    const start = fromZonedTime(`${key}T00:00:00.000`, KSA_TZ);
    return { start, end: new Date(start.getTime() + 86_400_000 - 1) };
};

/** True when [start, end] is exactly "today" in Riyadh. */
export const isKsaTodayRange = (start: DateLike, end: DateLike): boolean => {
    const today = ksaDayRange();
    const s = toDate(start).getTime();
    const e = toDate(end).getTime();
    // allow the end to be 23:59:00 or 23:59:59.999
    return s === today.start.getTime() && e <= today.end.getTime() && e >= today.end.getTime() - 60_000;
};

/** First day (Sunday) of the Riyadh week containing `d`, as "yyyy-MM-dd". */
export const ksaWeekKey = (d: DateLike): string => {
    const key = ksaDayKey(d);
    if (!key) return '';
    const [y, m, day] = key.split('-').map(Number);
    const utc = new Date(Date.UTC(y, m - 1, day));
    utc.setUTCDate(utc.getUTCDate() - utc.getUTCDay());
    return utc.toISOString().slice(0, 10);
};

/** "yyyy-MM" of the Riyadh month an instant falls on. */
export const ksaMonthKey = (d: DateLike): string => ksaDayKey(d).slice(0, 7);

/** Format an instant in Riyadh time with Intl options (locale defaults to English digits). */
export const formatKsa = (
    d: DateLike | null | undefined,
    options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' },
    locale: string = 'en-US'
): string => {
    if (d === null || d === undefined || d === '') return '';
    const date = toDate(d);
    return isValid(date) ? new Intl.DateTimeFormat(locale, { ...options, timeZone: KSA_TZ }).format(date) : '';
};

/** Riyadh date + time, e.g. "2026-12-14 21:15", for spreadsheets and plain text. */
export const formatKsaDateTime = (d: DateLike | null | undefined): string => {
    if (d === null || d === undefined || d === '') return '';
    const date = toDate(d);
    return isValid(date) ? formatInTimeZone(date, KSA_TZ, 'yyyy-MM-dd HH:mm') : '';
};
