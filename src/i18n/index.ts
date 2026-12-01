import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { z } from 'zod';
import { readStored, writeStored } from '../lib/storage';
import de from './locales/de.json';
import en from './locales/en.json';

export const LANGUAGES = ['en', 'de'] as const;
export type Language = (typeof LANGUAGES)[number];

const STORAGE_KEY = 'lang';
const languageSchema = z.enum(LANGUAGES);

function initialLanguage(): Language {
  return readStored(STORAGE_KEY, languageSchema) ?? (navigator.language.startsWith('de') ? 'de' : 'en');
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, de: { translation: de } },
  lng: initialLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

// Screen readers pick their voice from the page language.
document.documentElement.lang = i18n.language;

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
  writeStored(STORAGE_KEY, lng);
});

export default i18n;
