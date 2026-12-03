import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, type Language } from '../../i18n';
import { GUIDE, loadPage, type Audience } from './pages';
import { parseGuidePage } from './parse';

export interface LoadedPage {
  id: string;
  title: string;
  text: string;
}

const cache = new Map<string, Promise<LoadedPage[]>>();

/** Every page of a tutorial in a language (they are small; the contents need all titles). */
function loadTutorial(lang: Language, audience: Audience): Promise<LoadedPage[]> {
  const key = `${lang}/${audience}`;
  let pages = cache.get(key);
  if (!pages) {
    pages = Promise.all(
      GUIDE[audience].map(async ({ id }) => {
        const text = (await loadPage(lang, audience, id)) ?? '';
        return { id, title: parseGuidePage(text).title, text };
      }),
    );
    cache.set(key, pages);
  }
  return pages;
}

export function useGuideLanguage(): Language {
  const { i18n } = useTranslation();
  return LANGUAGES.includes(i18n.language as Language) ? (i18n.language as Language) : 'en';
}

/** The tutorial's pages in the current language; undefined while loading. */
export function useTutorial(audience: Audience): LoadedPage[] | undefined {
  const lang = useGuideLanguage();
  const [loaded, setLoaded] = useState<{ key: string; pages: LoadedPage[] }>();
  const key = `${lang}/${audience}`;
  useEffect(() => {
    let live = true;
    void loadTutorial(lang, audience).then((pages) => {
      if (live) setLoaded({ key, pages });
    });
    return () => {
      live = false;
    };
  }, [lang, audience, key]);
  return loaded?.key === key ? loaded.pages : undefined;
}
