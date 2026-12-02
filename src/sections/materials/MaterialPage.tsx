import { ArrowLeft, Check, CircleCheck, ExternalLink, Pencil } from 'lucide-react';
import { InstructorOnly } from '../../app/RequireInstructor';
import { repoUrl, REPO } from '../../publish/config';
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { CatalogItem } from '../../catalog/CatalogItem';
import { useContentItem, useVocabulary } from '../../catalog/useCatalog';
import type { Catalog, CatalogEntry } from '../../content/schema';
import { materialItemSchema } from '../../content/types/materialItem';
import { useActiveTime, useItemProgress } from '../../data/progress';
import { ItemSharing } from '../batches/ItemSharing';
import { useSession } from '../../data/session';
import { Button } from '../../ui/Button';
import { MarkdownHtml } from '../../ui/Markdown';
import { ItemReportButton } from '../reports/ReportButton';
import { renderMarkdownDocument, type TocEntry } from '../../ui/renderMarkdown';
import { Skeleton } from '../../ui/Skeleton';
import { Tag } from '../../ui/Tag';
import styles from './MaterialPage.module.css';

export function MaterialPage() {
  const { id } = useParams();
  return (
    <CatalogItem type="material" id={id}>
      {(catalog, entry) => <MaterialView key={entry.key} catalog={catalog} entry={entry} />}
    </CatalogItem>
  );
}

/** Reaching the end of a page completes it, but only after it was open this long. */
const MIN_READ_SECONDS = 10;

function MaterialView({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  const vocab = useVocabulary(catalog);
  const item = useContentItem(catalog, entry, materialItemSchema);
  usePageTitle(entry.title);
  const doc = useMemo(() => (item.status === 'ready' ? renderMarkdownDocument(item.item.body) : undefined), [item]);
  const articleRef = useRef<HTMLElement>(null);
  const { enabled: tracking, done, setDone, endRef } = useReadingProgress(entry, articleRef, doc !== undefined);

  return (
    <article lang={entry.lang} ref={articleRef}>
      <Link to="/material" className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" />
        {t('material.back')}
      </Link>
      <div className={styles.titleRow}>
        <h1>{entry.title}</h1>
        <InstructorOnly>
          <span className={styles.instructorActions}>
            <Link to={`/material/${entry.id}/edit`} className={styles.editLink}>
              <Pencil size={16} aria-hidden="true" /> {t('quiz.edit')}
            </Link>
            {entry.source && (
              <a href={repoUrl(`/blob/${REPO.base}/content/${entry.source}`)} target="_blank" rel="noopener noreferrer" className={styles.editLink}>
                <ExternalLink size={14} aria-hidden="true" /> {t('publish.onGitHub')}
              </a>
            )}
          </span>
        </InstructorOnly>
      </div>
      {entry.description && <p className="lead">{entry.description}</p>}
      <div className={styles.tags}>
        {entry.courses.map((c) => (
          <Tag key={c} color={`var(--course-${c}, var(--muted))`}>
            {vocab.courseName(c)}
          </Tag>
        ))}
        {entry.topics.map((topic) => (
          <Link key={topic} to={`/topic/${topic}`} className={styles.topicLink}>
            <Tag>{vocab.topicName(topic)}</Tag>
          </Link>
        ))}
      </div>
      <InstructorOnly>
        <ItemSharing catalog={catalog} entry={entry} />
      </InstructorOnly>

      {item.status === 'loading' && <Skeleton lines={8} />}
      {item.status === 'error' && (
        <p role="alert">
          {t('material.loadError')} <Button size="s" onClick={item.retry}>{t('catalog.retry')}</Button>
        </p>
      )}
      {doc && (
        <div className={styles.layout}>
          <div className={styles.body}>
            <MarkdownHtml html={doc.html} />
          </div>
          {doc.toc.length >= 2 && <Toc entries={doc.toc} />}
        </div>
      )}
      {doc && tracking && (
        <div ref={endRef} className={styles.done}>
          {done ? (
            <>
              <span className={styles.doneLabel}>
                <CircleCheck size={20} aria-hidden="true" />
                {t('progress.doneLabel')}
              </span>
              <Button size="s" variant="ghost" onClick={() => setDone(false)}>
                {t('progress.markNotDone')}
              </Button>
            </>
          ) : (
            <Button variant="primary" icon={<Check size={18} />} onClick={() => setDone(true)}>
              {t('progress.markDone')}
            </Button>
          )}
        </div>
      )}
      {doc && (
        <div className={styles.report}>
          <ItemReportButton entry={entry} />
        </div>
      )}
    </article>
  );
}

/**
 * Progress of a material page: opened on view, active time counted, percentage from how far the
 * student scrolled, done when the end comes into view (after MIN_READ_SECONDS) or when marked.
 */
function useReadingProgress(entry: CatalogEntry, articleRef: RefObject<HTMLElement | null>, ready: boolean) {
  const session = useSession();
  const { record, report, flush } = useItemProgress(entry.key, entry.type);
  const elapsed = useActiveTime((seconds) => report({ addTimeSec: seconds }));
  const endRef = useRef<HTMLDivElement>(null);
  const [reachedEnd, setReachedEnd] = useState(false);
  const autoCompleted = useRef(false);
  const maxPercent = useRef(0);
  const done = record?.completed ?? false;

  const setDone = useCallback(
    (value: boolean) => {
      autoCompleted.current = true;
      report(value ? { completed: true, percent: 100 } : { completed: false });
      flush();
    },
    [report, flush],
  );

  // Percentage = how far down the page the student has been (in steps of 10).
  useEffect(() => {
    if (!ready) return;
    const onScroll = () => {
      const el = articleRef.current;
      if (!el) return;
      const seen = (window.scrollY + window.innerHeight - el.offsetTop) / el.offsetHeight;
      const percent = Math.min(90, Math.floor(seen * 10) * 10);
      if (percent > Math.max(maxPercent.current, record?.percent ?? 0)) {
        maxPercent.current = percent;
        report({ percent });
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [ready, articleRef, record?.percent, report]);

  useEffect(() => {
    const el = endRef.current;
    if (!ready || !el) return;
    const observer = new IntersectionObserver(([e]) => e?.isIntersecting && setReachedEnd(true));
    observer.observe(el);
    return () => observer.disconnect();
  }, [ready]);

  useEffect(() => {
    if (reachedEnd && elapsed >= MIN_READ_SECONDS && !done && !autoCompleted.current) setDone(true);
  }, [reachedEnd, elapsed, done, setDone]);

  return { enabled: session.status === 'signedIn', done, setDone, endRef };
}

// Buttons rather than #anchors: with hash routing, a fragment link would be read as a route.
function Toc({ entries }: { entries: TocEntry[] }) {
  const { t } = useTranslation();
  return (
    <nav className={styles.toc} aria-label={t('material.onThisPage')}>
      <h2>{t('material.onThisPage')}</h2>
      <ul>
        {entries.map((e) => (
          <li key={e.id} data-level={e.level}>
            <button type="button" onClick={() => document.getElementById(e.id)?.scrollIntoView({ behavior: 'smooth' })}>
              {e.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
