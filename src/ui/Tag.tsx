import type { ReactNode } from 'react';
import styles from './Tag.module.css';

export interface TagProps {
  children: ReactNode;
  /** A CSS colour or variable, e.g. "var(--course-data-science)"; neutral when omitted. */
  color?: string;
}

export function Tag({ children, color }: TagProps) {
  return (
    <span className={styles.tag} style={color ? { ['--tag-color' as string]: color } : undefined}>
      {children}
    </span>
  );
}
