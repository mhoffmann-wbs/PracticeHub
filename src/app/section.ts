import type { LucideIcon } from 'lucide-react';
import type { RouteObject } from 'react-router';

export type Role = 'student' | 'instructor';

export interface SectionNav {
  icon: LucideIcon;
  /** i18n key of the navigation label. */
  labelKey: string;
  /** Position in the navigation, ascending. */
  order: number;
  /** Roles that see the entry; everyone when omitted. */
  roles?: readonly Role[];
}

/**
 * A top-level area of the app. Sections register themselves in sections.ts; the shell builds
 * navigation and routes from that list, so adding a section never changes the layout.
 * Later steps extend this interface (progress, dashboard columns, Today contributions).
 */
export interface Section {
  id: string;
  /** URL path without slashes; '' for the home page. The section's routes are nested under it. */
  path: string;
  routes: RouteObject[];
  nav?: SectionNav;
  /** Content types this section owns. */
  contentTypes?: readonly SectionContentType[];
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
}

export interface NavEntry extends SectionNav {
  id: string;
  to: string;
}

export function contentTypesOf(sections: readonly Section[]): Record<string, SectionContentType> {
  return Object.fromEntries(sections.flatMap((s) => s.contentTypes ?? []).map((t) => [t.type, t]));
}

export function navEntries(sections: readonly Section[], role: Role): NavEntry[] {
  return sections
    .flatMap((s) => (s.nav && (!s.nav.roles || s.nav.roles.includes(role)) ? [{ ...s.nav, id: s.id, to: `/${s.path}` }] : []))
    .sort((a, b) => a.order - b.order);
}
