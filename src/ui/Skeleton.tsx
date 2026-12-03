import styles from './Skeleton.module.css';

export interface SkeletonProps {
  /** Number of text lines; the last one is shorter. */
  lines?: number;
  height?: number;
}

export function Skeleton({ lines = 1, height = 14 }: SkeletonProps) {
  return (
    <div className={styles.group} aria-hidden="true" data-skeleton>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className={styles.line} style={{ height, width: lines > 1 && i === lines - 1 ? '60%' : '100%' }} />
      ))}
    </div>
  );
}
