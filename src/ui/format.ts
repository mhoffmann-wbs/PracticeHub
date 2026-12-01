import type { TFunction } from 'i18next';

// Formatting helpers for progress views.

/** "< 1 min", "12 min", "2 h 5 min". */
export function formatDuration(seconds: number, t: TFunction): string {
  const minutes = Math.round(seconds / 60);
  if (seconds > 0 && minutes < 1) return t('time.underMinute');
  if (minutes < 60) return t('time.minutes', { count: minutes });
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? t('time.hoursMinutes', { hours, minutes: rest }) : t('time.hours', { count: hours });
}

/** "just now", "5 minutes ago", "yesterday", "3 days ago", or a date after a month. */
export function formatRelative(date: Date, locale: string, now = Date.now()): string {
  const seconds = Math.round((date.getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(0, 'second');
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86_400) return rtf.format(Math.round(seconds / 3600), 'hour');
  if (abs < 30 * 86_400) return rtf.format(Math.round(seconds / 86_400), 'day');
  return date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
}
