import { Hammer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../ui/EmptyState';
import { usePageTitle } from './usePageTitle';

/** Placeholder page for sections that later steps build. */
export function ComingSoon({ labelKey }: { labelKey: string }) {
  const { t } = useTranslation();
  const name = t(labelKey);
  usePageTitle(name);
  return (
    <EmptyState icon={<Hammer size={28} />} title={name} headingLevel={1}>
      <p>{t('comingSoon.body')}</p>
    </EmptyState>
  );
}
