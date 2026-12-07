import type { Language } from '../../i18n';

// The tutorials (docs/plan/33-tutorials.md): their pages in order, and which sections of the app
// each page describes (a test checks that every section is covered). The text is in
// pages/<lang>/<audience>/<page>.md.

export const AUDIENCES = ['students', 'instructors'] as const;
export type Audience = (typeof AUDIENCES)[number];

export interface GuidePageDef {
  id: string;
  /** Section ids (src/app/sections.ts) the page describes. */
  sections: readonly string[];
}

export const GUIDE: Record<Audience, readonly GuidePageDef[]> = {
  students: [
    { id: 'start', sections: ['account'] },
    { id: 'today', sections: ['home'] },
    { id: 'quizzes', sections: ['quizzes'] },
    { id: 'live', sections: ['live'] },
    { id: 'games', sections: ['live'] },
    { id: 'flashcards', sections: ['flashcards'] },
    { id: 'warmups', sections: ['warmups'] },
    { id: 'assignments', sections: ['tasks'] },
    { id: 'material', sections: ['materials', 'search', 'topic'] },
    { id: 'progress', sections: ['progress'] },
    { id: 'reports', sections: ['reports'] },
    { id: 'account', sections: ['account', 'privacy'] },
  ],
  instructors: [
    { id: 'start', sections: ['account', 'publishing'] },
    { id: 'batches', sections: ['batches'] },
    { id: 'sharing', sections: ['batches'] },
    { id: 'dashboard', sections: ['batches'] },
    { id: 'assignments', sections: ['tasks', 'reviews'] },
    { id: 'content', sections: ['publishing', 'quizzes', 'materials', 'flashcards', 'warmups'] },
    { id: 'importing', sections: ['quizzes', 'flashcards', 'warmups'] },
    { id: 'live', sections: ['live'] },
    { id: 'games', sections: ['live'] },
    { id: 'reports', sections: ['reports'] },
  ],
};

const files = import.meta.glob<string>('./pages/*/*/*.md', { query: '?raw', import: 'default' });

export const pagePath = (lang: Language, audience: Audience, id: string) => `./pages/${lang}/${audience}/${id}.md`;

/** All page files that exist, as paths like ./pages/en/students/start.md. */
export const pageFiles = () => Object.keys(files);

export async function loadPage(lang: Language, audience: Audience, id: string): Promise<string | undefined> {
  return files[pagePath(lang, audience, id)]?.();
}

export const isAudience = (value: string | undefined): value is Audience => AUDIENCES.includes(value as Audience);

export const findPage = (audience: Audience, id: string | undefined) => GUIDE[audience].findIndex((p) => p.id === id);
