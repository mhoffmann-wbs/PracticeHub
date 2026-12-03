import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { PageLoading } from '../../app/PageLoading';
import { isInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { useSession } from '../../data/session';
import { Markdown } from '../../ui/Markdown';
import { Example } from './Example';
import { isAudience, type Audience } from './pages';
import { parseGuidePage } from './parse';
import { useGuideLanguage, useTutorial } from './useGuide';
import styles from './Guide.module.css';

/**
 * A whole tutorial on one page, for printing: a cover, the contents and every page with its
 * examples. scripts/guidePdf.ts turns it into the PDF files, from a site without accounts (which
 * has no instructors to check).
 */
export function GuidePrintPage() {
  const { audience } = useParams();
  const session = useSession();
  if (audience === 'instructors' && session.status === 'loading') return <PageLoading inline />;
  if (!isAudience(audience) || (audience === 'instructors' && session.status !== 'disabled' && !isInstructor(session))) return <NotFound />;
  return <PrintedTutorial key={audience} audience={audience} />;
}

function PrintedTutorial({ audience }: { audience: Audience }) {
  const { t } = useTranslation();
  const lang = useGuideLanguage();
  const pages = useTutorial(audience);
  usePageTitle(t(`guide.${audience}`));
  if (!pages) return <PageLoading inline />;

  // Hash routing: a fragment link would change the route, so the contents scroll instead (the PDF
  // script keeps the links, which become links inside the file).
  const scrollTo = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView();
  };

  return (
    <article className={styles.print} data-guide-print={audience}>
      <header className={styles.cover}>
        <p className={styles.coverApp}>{t('app.name')}</p>
        <h1>{t(`guide.${audience}`)}</h1>
        <p className={styles.coverLead}>{t(`guide.${audience}Lead`)}</p>
        <p className={styles.muted}>{new Date().toLocaleDateString(lang, { dateStyle: 'long' })}</p>
      </header>
      <nav className={styles.printContents} aria-label={t('guide.contents')}>
        <h2>{t('guide.contents')}</h2>
        <ol>
          {pages.map((p) => (
            <li key={p.id}>
              <a href={`#page-${p.id}`} onClick={(e) => scrollTo(e, `page-${p.id}`)}>
                {p.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {pages.map((p, i) => {
        const parsed = parseGuidePage(p.text);
        return (
          <section key={p.id} id={`page-${p.id}`} className={styles.chapter} aria-labelledby={`page-${p.id}-title`}>
            <h2 id={`page-${p.id}-title`} className={styles.chapterTitle}>
              <span className={styles.chapterNumber}>{i + 1}</span> {parsed.title}
            </h2>
            {parsed.blocks.map((block, j) => (
              <Fragment key={j}>{block.kind === 'markdown' ? <Markdown source={block.source} /> : <Example id={block.id} />}</Fragment>
            ))}
          </section>
        );
      })}
    </article>
  );
}
