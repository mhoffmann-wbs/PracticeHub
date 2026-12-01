import { BookOpen, Layers, ListChecks, SquareTerminal } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../ui/Card';
import styles from './AuthLayout.module.css';

/** Sign-in, sign-up and reset pages: what PracticeHub is on one side, the form on the other. */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  const features = [
    { icon: ListChecks, text: t('landing.quizzes') },
    { icon: Layers, text: t('landing.flashcards') },
    { icon: SquareTerminal, text: t('landing.warmups') },
    { icon: BookOpen, text: t('landing.material') },
  ];
  return (
    <div className={styles.layout}>
      <section className={styles.pitch}>
        <h1>{t('landing.title')}</h1>
        <p className="lead">{t('landing.lead')}</p>
        <ul className={styles.features}>
          {features.map(({ icon: Icon, text }) => (
            <li key={text}>
              <Icon size={20} aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      </section>
      <Card as="section" className={styles.form} aria-labelledby="auth-title">
        <h2 id="auth-title">{title}</h2>
        {children}
      </Card>
    </div>
  );
}
