import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import styles from './Quizzes.module.css';

/** Back link, title and actions above a quiz; `extra` goes below the tags. */
export function QuizHeader({
  title,
  description,
  tags,
  actions,
  extra,
  backTo = '/quizzes',
  backLabel,
}: {
  title: string;
  description?: string;
  tags?: ReactNode;
  actions?: ReactNode;
  extra?: ReactNode;
  backTo?: string;
  /** Defaults to "All quizzes". */
  backLabel?: string;
}) {
  const { t } = useTranslation();
  return (
    <header className={styles.header}>
      <Link to={backTo} className={styles.back}>
        <ArrowLeft size={16} aria-hidden="true" />
        {backLabel ?? t('quiz.backToQuizzes')}
      </Link>
      <div className={styles.titleRow}>
        <h1>{title}</h1>
        {actions && <div className={styles.headerActions}>{actions}</div>}
      </div>
      {description && <p className="lead">{description}</p>}
      {tags && <div className={styles.tags}>{tags}</div>}
      {extra}
    </header>
  );
}
