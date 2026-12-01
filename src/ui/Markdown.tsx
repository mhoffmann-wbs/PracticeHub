import { useMemo } from 'react';
import { renderMarkdown } from './renderMarkdown';
import styles from './Markdown.module.css';

export function Markdown({ source }: { source: string }) {
  const html = useMemo(() => renderMarkdown(source), [source]);
  return <MarkdownHtml html={html} />;
}

/** Shows HTML that came from renderMarkdown or renderMarkdownDocument (which escape raw HTML). */
export function MarkdownHtml({ html }: { html: string }) {
  return <div className={styles.markdown} dangerouslySetInnerHTML={{ __html: html }} />;
}
