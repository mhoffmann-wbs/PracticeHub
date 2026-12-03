import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { Fragment, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useParams } from 'react-router';
import { NotFound } from '../../app/NotFound';
import { PageLoading } from '../../app/PageLoading';
import { isInstructor } from '../../app/RequireInstructor';
import { usePageTitle } from '../../app/usePageTitle';
import { useSession } from '../../data/session';
import { Markdown } from '../../ui/Markdown';
import { Skeleton } from '../../ui/Skeleton';
import { Example } from './Example';
import { findPage, isAudience, type Audience } from './pages';
import { parseGuidePage } from './parse';
import { useTutorial } from './useGuide';
import styles from './Guide.module.css';

export function GuidePage() {
  const { audience, page } = useParams();
  const session = useSession();
  if (audience === 'instructors' && session.status === 'loading') return <PageLoading inline />;
  // The instructors' tutorial is only for instructors.
  if (!isAudience(audience) || findPage(audience, page) < 0 || (audience === 'instructors' && !isInstructor(session))) return <NotFound />;
  return <TutorialPage key={`${audience}/${page}`} audience={audience} id={page!} />;
}

function TutorialPage({ audience, id }: { audience: Audience; id: string }) {
  const { t } = useTranslation();
  const pages = useTutorial(audience);
  const index = findPage(audience, id);
  const current = pages?.[index];
  const parsed = useMemo(() => (current ? parseGuidePage(current.text) : undefined), [current]);
  usePageTitle(parsed?.title || t('guide.title'));
  const previous = pages?.[index - 1];
  const next = pages?.[index + 1];

  return (
    <div className={styles.layout}>
      <article className={styles.body}>
        <Link to="/guide" className={styles.back}>
          <ArrowLeft size={16} aria-hidden="true" /> {t(`guide.${audience}`)}
        </Link>
        {parsed ? (
          <>
            <h1>{parsed.title}</h1>
            {parsed.blocks.map((block, i) => (
              <Fragment key={i}>{block.kind === 'markdown' ? <Markdown source={block.source} /> : <Example id={block.id} />}</Fragment>
            ))}
          </>
        ) : (
          <>
            <h1>
              <Skeleton height={32} />
            </h1>
            <Skeleton lines={6} />
          </>
        )}
        <nav className={styles.pager} aria-label={t('guide.pager')}>
          {previous && (
            <Link to={`/guide/${audience}/${previous.id}`} rel="prev">
              <ArrowLeft size={16} aria-hidden="true" /> {previous.title}
            </Link>
          )}
          {next && (
            <Link to={`/guide/${audience}/${next.id}`} rel="next" className={styles.next}>
              {next.title} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </nav>
      </article>
      <nav className={styles.contents} aria-label={t('guide.contents')}>
        <h2>
          <BookOpen size={14} aria-hidden="true" /> {t(`guide.${audience}`)}
        </h2>
        <ol>
          {(pages ?? []).map((p) => (
            <li key={p.id}>
              <NavLink to={`/guide/${audience}/${p.id}`}>{p.title}</NavLink>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
