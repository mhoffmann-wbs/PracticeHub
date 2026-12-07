import { Trash2 } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Catalog, CatalogEntry } from '../content/schema';
import { Button } from '../ui/Button';

const DeleteItemDialog = lazy(async () => ({ default: (await import('./DeleteItemDialog')).DeleteItemDialog }));

/** Instructors, on a library item's page: delete it with a pull request (step 41). */
export function DeleteItemButton({ catalog, entry }: { catalog: Catalog; entry: CatalogEntry }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="s" icon={<Trash2 size={16} />} onClick={() => setOpen(true)}>
        {t('deleteItem.button')}
      </Button>
      {open && (
        <Suspense fallback={null}>
          <DeleteItemDialog catalog={catalog} entry={entry} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
