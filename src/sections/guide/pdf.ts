// The tutorials as PDF files (scripts/guidePdf.ts renders them into public/guide/ before the
// build; the guide index links to them). Node-safe, so the script shares the names; a test checks
// that the lists match AUDIENCES and LANGUAGES.

export const PDF_AUDIENCES = ['students', 'instructors'] as const;
export const PDF_LANGUAGES = ['en', 'de'] as const;

/** Path of a tutorial's PDF, relative to the site's base (and to public/). */
export const guidePdfFile = (audience: string, lang: string) => `guide/practicehub-guide-${audience}-${lang}.pdf`;
