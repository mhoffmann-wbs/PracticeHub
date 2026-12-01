import { useMemo } from 'react';
import { renderMarkdown } from './renderMarkdown';
import styles from './Markdown.module.css';

export function Markdown({ source }: { source: string }) {
  const html = useMemo(() => renderMarkdown(source), [source]);
  // Safe: renderMarkdown escapes raw HTML (see renderMarkdown.ts).
  return <div className={styles.markdown} dangerouslySetInnerHTML={{ __html: html }} />;
}
