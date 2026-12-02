import { Download } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { downloadCsv, preferredSeparator, rememberSeparator, type CsvCell, type CsvSeparator } from '../lib/csv';
import { Button } from './Button';
import { Select } from './Field';
import styles from './CsvExport.module.css';

export interface CsvExportProps {
  /** File name without ".csv". */
  fileName: string;
  /** The rows, built when the button is pressed (the first one is the header). */
  rows: () => readonly (readonly CsvCell[])[];
  label?: string;
  disabled?: boolean;
}

/** "Download CSV" with the separator choice: commas, or semicolons for German Excel (remembered). */
export function CsvExport({ fileName, rows, label, disabled }: CsvExportProps) {
  const { t, i18n } = useTranslation();
  const [separator, setSeparator] = useState<CsvSeparator>(() => preferredSeparator(i18n.language));
  return (
    <span className={styles.export}>
      <Button size="s" icon={<Download size={16} />} disabled={disabled} onClick={() => downloadCsv(`${fileName}.csv`, rows(), separator)}>
        {label ?? t('csv.download')}
      </Button>
      <Select
        className={styles.separator}
        aria-label={t('csv.format')}
        value={separator}
        onChange={(e) => {
          const next = e.target.value as CsvSeparator;
          setSeparator(next);
          rememberSeparator(next);
        }}
      >
        <option value=",">{t('csv.comma')}</option>
        <option value=";">{t('csv.semicolon')}</option>
      </Select>
    </span>
  );
}
