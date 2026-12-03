import type { ReactNode } from 'react';
import styles from './Flashcards.module.css';

/**
 * A flashcard that turns over. Both sides share one grid cell, so the card keeps its size when
 * flipped (the taller side sets it; most cards fit the minimum height). The side facing away is
 * hidden from assistive technology. Give it a `key` per card, so a new card starts on its front
 * instead of turning back over the next card's answer.
 */
export function FlipCard({ label, front, back, flipped, ariaLabel }: { label: ReactNode; front: ReactNode; back: ReactNode; flipped: boolean; ariaLabel: string }) {
  return (
    <section className={styles.flip} data-flipped={flipped || undefined} aria-label={ariaLabel} aria-live="polite">
      <div className={styles.flipInner}>
        <div className={styles.face} aria-hidden={flipped}>
          <p className={styles.subtopicLabel}>{label}</p>
          {front}
        </div>
        <div className={`${styles.face} ${styles.faceBack}`} aria-hidden={!flipped}>
          <p className={styles.subtopicLabel}>{label}</p>
          {back}
        </div>
      </div>
    </section>
  );
}
