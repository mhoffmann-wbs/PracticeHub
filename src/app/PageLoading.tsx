import { Logo } from '../ui/Logo';
import styles from './PageLoading.module.css';

/** Placeholder while the app or a page's code or data is loading; `inline` inside the content area. */
export function PageLoading({ inline }: { inline?: boolean }) {
  return (
    <div className={inline ? styles.inline : styles.loading} aria-busy="true">
      <Logo size={40} />
    </div>
  );
}
