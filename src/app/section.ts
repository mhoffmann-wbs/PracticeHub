import type { LucideIcon } from 'lucide-react';
import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import type { BatchParts, ContentDashboard } from './dashboard';
import type { TodayPart } from './today';

/** Who is using the app; 'guest' is signed out (only when accounts are enabled). */
export type Role = 'guest' | 'student' | 'instructor';

export interface SectionNav {
  icon: LucideIcon;
  /** i18n key of the navigation label. */
  labelKey: string;
  /** Position in the navigation, ascending. */
  order: number;
  /**
   * Roles that see the entry; signed-in users (students and instructors) when omitted. Entries
   * only instructors see are listed apart, below the ones students see too.
   */
  roles?: readonly Role[];
  /**
   * A count next to the entry (e.g. open reports); renders nothing when there's nothing to count.
   * Part of the initial bundle, so it must stay light (no Firebase).
   */
  badge?: ComponentType;
  /** 'top' shows the entry as an icon button in the top bar instead of the side and bottom navigation. */
  placement?: 'top';
}

/**
 * A top-level area of the app. Sections register themselves in sections.ts; the shell builds
 * navigation and routes from that list, so adding a section never changes the layout.
 * Later steps extend this interface when they need a new hook.
 */
export interface Section {
  id: string;
  /** URL path without slashes; '' for the home page. The section's routes are nested under it. */
  path: string;
  routes: RouteObject[];
  nav?: SectionNav;
  /** Content types this section owns. */
  contentTypes?: readonly SectionContentType[];
  /**
   * A notice above every page (e.g. "Live now"); it renders nothing when there's nothing to say.
   * Part of the initial bundle, so it must stay light (no Firebase).
   */
  banner?: ComponentType;
  /** Its items on the Today page (due, continue, new, ...), loaded when the page opens. */
  today?: () => Promise<TodayPart>;
  /** Its cards on a batch's overview and student pages, loaded when they open. */
  batchParts?: () => Promise<BatchParts>;
}

/** How a section's content type appears in catalog lists, search and topic pages. */
export interface SectionContentType {
  /** Content type as in content keys ("material", "quiz", ...). */
  type: string;
  icon: LucideIcon;
  /** i18n key of the type's name, e.g. "types.quiz". */
  labelKey: string;
  /** Route of an item of this type. */
  href: (id: string) => string;
  /** Route of the list of all items of this type. */
  listHref: string;
  /** Its parts of the instructor dashboard, loaded when a dashboard page needs them. */
  dashboard?: () => Promise<ContentDashboard>;
  /** false: not practice, so not tracked (no progress page, dashboard columns or badges), e.g. material. */
  progress?: false;
}

export interface NavEntry extends SectionNav {
  id: string;
  to: string;
  /** 'instructor' when only instructors see it. */
  group: 'main' | 'instructor';
}

export function contentTypesOf(sections: readonly Section[]): Record<string, SectionContentType> {
  return Object.fromEntries(sections.flatMap((s) => s.contentTypes ?? []).map((t) => [t.type, t]));
}

const SIGNED_IN: readonly Role[] = ['student', 'instructor'];

/** Routes with this handle are open to guests (sign-in, privacy, ...); all others need an account. */
export const PUBLIC_ROUTE = { public: true } as const;

/** The entries `role` sees: the ones students see too first, then those only for instructors, each by order. */
export function navEntries(sections: readonly Section[], role: Role): NavEntry[] {
  const groupOf = (nav: SectionNav) => (nav.roles?.length && nav.roles.every((r) => r === 'instructor') ? 'instructor' : 'main');
  return sections
    .flatMap((s) => (s.nav && (s.nav.roles ?? SIGNED_IN).includes(role) ? [{ ...s.nav, id: s.id, to: `/${s.path}`, group: groupOf(s.nav) } as const] : []))
    .sort((a, b) => Number(a.group === 'instructor') - Number(b.group === 'instructor') || a.order - b.order);
}

/** Content types whose items count as practice (progress page, dashboard, badges). */
export const isTracked = (contentTypes: Record<string, SectionContentType>, type: string) => !!contentTypes[type] && contentTypes[type].progress !== false;
