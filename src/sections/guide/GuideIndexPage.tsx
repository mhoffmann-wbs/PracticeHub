import { Download, GraduationCap, Presentation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { roleOf } from '../../app/Shell';
import { usePageTitle } from '../../app/usePageTitle';
import { useSession } from '../../data/session';
import { Card } from '../../ui/Card';
import { Skeleton } from '../../ui/Skeleton';
import { AUDIENCES, type Audience } from './pages';
import { guidePdfFile } from './pdf';
import { useGuideLanguage, useTutorial } from './useGuide';
import styles from './Guide.module.css';

const ICONS = { students: GraduationCap, instructors: Presentation };

export function GuideIndexPage() {
  const { t } = useTranslation();
  usePageTitle(t('guide.title'));
  // The instructors' tutorial is only for instructors, and comes first for them.
  const audiences: readonly Audience[] = roleOf(useSession()) === 'instructor' ? [...AUDIENCES].reverse() : ['students'];
  return (
    <>
      <h1>{t('guide.title')}</h1>
      <p className="lead">{t('guide.lead')}</p>
      <div className={styles.tutorials}>
        {audiences.map((audience) => (
          <Tutorial key={audience} audience={audience} />
        ))}
      </div>
    </>
  );
}

function Tutorial({ audience }: { audience: Audience }) {
  const { t } = useTranslation();
  const pages = useTutorial(audience);
  const lang = useGuideLanguage();
  const Icon = ICONS[audience];
  return (
    <Card as="section" className={styles.tutorial}>
      <div className={styles.tutorialHead}>
        <h2>
          <Icon size={22} aria-hidden="true" /> {t(`guide.${audience}`)}
        </h2>
        <a className={styles.download} href={`${import.meta.env.BASE_URL}${guidePdfFile(audience, lang)}`} download aria-label={t('guide.downloadPdf')} title={t('guide.downloadPdf')}>
          <Download size={16} aria-hidden="true" /> PDF
        </a>
      </div>
      <p className={styles.muted}>{t(`guide.${audience}Lead`)}</p>
      {pages ? (
        <ol>
          {pages.map((p) => (
            <li key={p.id}>
              <Link to={`/guide/${audience}/${p.id}`}>{p.title}</Link>
            </li>
          ))}
        </ol>
      ) : (
        <Skeleton lines={6} />
      )}
    </Card>
  );
}
