import { useTranslation } from 'react-i18next';
import styles from './PersonName.module.css';
import { Tag } from './Tag';

/** A student's or guest's name; guests (step 17) are set in italics with a "Guest" tag, so instructors tell them apart at a glance. */
export function PersonName({ name, guest }: { name: string; guest?: boolean }) {
  const { t } = useTranslation();
  if (!guest) return <>{name}</>;
  return (
    <span className={styles.guest}>
      <em>{name}</em> <Tag color="var(--warn)">{t('guest.tag')}</Tag>
    </span>
  );
}
