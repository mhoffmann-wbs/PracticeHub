import type { HTMLAttributes } from 'react';
import styles from './Card.module.css';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'section' | 'li';
  /** Highlights on hover, for cards that contain a link covering the whole card. */
  interactive?: boolean;
}

export function Card({ as: Tag = 'div', interactive, className, ...rest }: CardProps) {
  return <Tag className={[styles.card, interactive && styles.interactive, className].filter(Boolean).join(' ')} {...rest} />;
}
