import { createContext, useContext, useMemo } from 'react';
import { renderMarkdown, type ImageResolver } from './renderMarkdown';
import styles from './Markdown.module.css';

/**
 * Resolves relative image paths for all Markdown inside it (e.g. everything a quiz shows: its
 * questions, options and explanations). An `images` prop on `Markdown` wins.
 */
export const MarkdownImages = createContext<ImageResolver | undefined>(undefined);

/** `images` resolves relative image paths (a flashcard pack's images/…); pass a stable function. */
export function Markdown({ source, images }: { source: string; images?: ImageResolver }) {
  const inherited = useContext(MarkdownImages);
  const resolve = images ?? inherited;
  const html = useMemo(() => renderMarkdown(source, resolve), [source, resolve]);
  return <MarkdownHtml html={html} />;
}

/** Shows HTML that came from renderMarkdown or renderMarkdownDocument (which escape raw HTML). */
export function MarkdownHtml({ html }: { html: string }) {
  return <div className={styles.markdown} dangerouslySetInnerHTML={{ __html: html }} />;
}
