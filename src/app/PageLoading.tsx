import { Logo } from '../ui/Logo';
import styles from './PageLoading.module.css';

/** Full-page placeholder while the app shell or a page's code is loading. */
export function PageLoading() {
  return (
    <div className={styles.loading} aria-busy="true">
      <Logo size={40} />
    </div>
  );
}
