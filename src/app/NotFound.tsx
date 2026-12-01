import { Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { EmptyState } from '../ui/EmptyState';
import { usePageTitle } from './usePageTitle';

export function NotFound() {
  const { t } = useTranslation();
  usePageTitle(t('notFound.title'));
  return (
    <EmptyState icon={<Compass size={28} />} title={t('notFound.title')} headingLevel={1} action={<Link to="/">{t('notFound.home')}</Link>}>
      <p>{t('notFound.body')}</p>
    </EmptyState>
  );
}
