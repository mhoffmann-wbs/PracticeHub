// Problem reports (reports/{id}) as the app uses them: plain values with times in milliseconds.
// No Firebase here, so the session and the shell can use it.

export const REPORT_CATEGORIES = ['wrong', 'unclear', 'typo', 'broken', 'other'] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const REPORT_STATUSES = ['open', 'fixed', 'wontfix'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Reports per student in 24 hours from their first one (enforced by the rules). */
export const REPORT_LIMIT = 10;
const DAY = 24 * 3600_000;

/** `itemId` of a report on the whole item (a material page, a quiz as a whole) rather than one question. */
export const WHOLE_ITEM = '*';

export interface Report {
  id: string;
  contentKey: string;
  /** The question, card or task, or WHOLE_ITEM. */
  itemId: string;
  /** Its text when it was reported (title or front), so the report reads well after edits. */
  excerpt: string;
  category: ReportCategory;
  message: string;
  /** The catalog version the student saw. */
  version: string;
  uid: string;
  displayName: string;
  createdAt: number | null;
  status: ReportStatus;
  /** The instructor's answer, shown to the reporter. */
  reply: string | null;
  /** The pull request that answers it, until it is merged (then the report is fixed) or closed. */
  pull: number | null;
  updatedAt: number | null;
}

/** What the reporter is told about: a status other than open, or a reply. */
export const isAnswered = (r: Report) => r.status !== 'open' || r.reply !== null;

/** Answered reports the reporter hasn't seen since they were answered. */
export const unseenAnswers = (reports: readonly Report[], seenAt: number) => reports.filter((r) => isAnswered(r) && (r.updatedAt ?? 0) > seenAt);

export interface ReportGroup {
  contentKey: string;
  reports: Report[];
}

const newestFirst = (a: Report, b: Report) => (b.createdAt ?? Infinity) - (a.createdAt ?? Infinity);

/** Reports per content item, newest first; the item with the newest report first. */
export function groupReports(reports: readonly Report[]): ReportGroup[] {
  const groups = new Map<string, Report[]>();
  for (const r of [...reports].sort(newestFirst)) groups.set(r.contentKey, [...(groups.get(r.contentKey) ?? []), r]);
  return [...groups].map(([contentKey, list]) => ({ contentKey, reports: list }));
}

export interface ReportLimit {
  windowStart: number;
  count: number;
}

/**
 * The rate-limit counter after one more report, or undefined when the limit is reached. A new
 * window starts 24 hours after the last one started (`fresh`: its start is the server time).
 */
export function nextLimit(current: ReportLimit | undefined, now: number): { fresh: true } | { fresh: false; count: number } | undefined {
  if (!current || now > current.windowStart + DAY) return { fresh: true };
  return current.count < REPORT_LIMIT ? { fresh: false, count: current.count + 1 } : undefined;
}

/** Open reports waiting for a pull request, by its number. */
export function waitingOnPulls(reports: readonly Report[]): Map<number, string[]> {
  const pulls = new Map<number, string[]>();
  for (const r of reports) if (r.status === 'open' && r.pull !== null) pulls.set(r.pull, [...(pulls.get(r.pull) ?? []), r.id]);
  return pulls;
}

/** Link to the item's editor with the reported question, card or task selected (nothing for the whole item). */
export function editorLink(itemHref: string, itemId: string, reportIds: readonly string[]): string {
  const params = new URLSearchParams({ ...(itemId === WHOLE_ITEM ? {} : { item: itemId }), reports: reportIds.join(',') });
  return `${itemHref}/edit?${params.toString()}`;
}
