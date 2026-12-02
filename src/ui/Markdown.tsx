import { useMemo } from 'react';
import { renderMarkdown, type ImageResolver } from './renderMarkdown';
import styles from './Markdown.module.css';

/** `images` resolves relative image paths (a flashcard pack's images/…); pass a stable function. */
export function Markdown({ source, images }: { source: string; images?: ImageResolver }) {
  const html = useMemo(() => renderMarkdown(source, images), [source, images]);
  return <MarkdownHtml html={html} />;
}

/** Shows HTML that came from renderMarkdown or renderMarkdownDocument (which escape raw HTML). */
export function MarkdownHtml({ html }: { html: string }) {
  return <div className={styles.markdown} dangerouslySetInnerHTML={{ __html: html }} />;
}
