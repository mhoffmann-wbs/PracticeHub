import type { TFunction } from 'i18next';
import { timedStatus, type Assignment } from '../data/assignmentModel';

export const formatDate = (ms: number, locale: string) => new Date(ms).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
export const formatDateTime = (ms: number, locale: string) =>
  new Date(ms).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** "Due Fri, 12 Dec", "Timed quiz · open until Tue, 3 Dec, 11:00", ... */
export function describeAssignment(a: Assignment, t: TFunction, locale: string, now: number): string {
  if (a.kind === 'share') return a.dueAt === null ? t('assign.assigned') : t('assign.due', { date: formatDate(a.dueAt, locale) });
  const status = timedStatus(a, now);
  if (status === 'upcoming') return t('assign.timedUpcoming', { date: formatDateTime(a.opensAt, locale) });
  if (status === 'open') return t('assign.timedOpen', { date: formatDateTime(a.closesAt, locale) });
  return t('assign.timedClosed', { date: formatDateTime(a.closesAt, locale) });
}

/** "1:02:05" or "4:09": time left on a countdown. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}
