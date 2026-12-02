import { PartyPopper, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NOT_ON_CARD } from '../../content/quiz/bingo';
import type { LiveSession } from '../../data/liveModel';
import { sendAnswer, useMyCard } from '../../data/liveSessions';
import type { Participant } from '../../data/schemas';
import { Button } from '../../ui/Button';
import { FormError } from '../../ui/Field';
import { useAction } from '../../ui/useAction';
import styles from './Live.module.css';

// Bingo's views (docs/plan/32-bingo.md): the student's card to tap, and the bingos.

/** A bingo card; with `onTap`, the cells are buttons. */
export function BingoCard({ cells, marked, onTap, disabled }: { cells: readonly string[]; marked: readonly number[]; onTap?: (text: string) => void; disabled?: boolean }) {
  const { t } = useTranslation();
  const size = Math.round(Math.sqrt(cells.length));
  return (
    <div className={styles.bingoCard} style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }} role="group" aria-label={t('bingo.card')}>
      {cells.map((text, i) => {
        const free = text === '';
        const on = marked.includes(i);
        if (free) {
          return (
            <span key={i} className={styles.bingoCell} data-free>
              <Star size={18} aria-label={t('bingo.free')} role="img" />
            </span>
          );
        }
        return onTap ? (
          <button key={i} type="button" className={styles.bingoCell} data-marked={on || undefined} disabled={disabled || on} aria-pressed={on} onClick={() => onTap(text)}>
            {text}
          </button>
        ) : (
          <span key={i} className={styles.bingoCell} data-marked={on || undefined}>
            {on && <span className="visually-hidden">{t('bingo.marked')} </span>}
            {text}
          </span>
        );
      })}
    </div>
  );
}

/** The student's card: tap the answer (or "not on my card") while the question is open. */
export function StudentBingo({ session: s, uid, canTap, myBingo }: { session: LiveSession; uid: string; canTap: boolean; myBingo: boolean }) {
  const { t } = useTranslation();
  const card = useMyCard(s.id, uid, true);
  const { pending, error, run } = useAction();
  if (card.status !== 'ready' || !card.data) return <p className={styles.muted}>{t('bingo.cardComing')}</p>;
  const tap = (text: string) => s.questionId && void run(() => sendAnswer(s.id, s.questionId!, text));
  return (
    <div className={styles.bingoStudent}>
      {myBingo && (
        <p className={styles.bigText} role="status">
          <PartyPopper size={26} aria-hidden="true" /> {t('bingo.yourBingo')}
        </p>
      )}
      <BingoCard cells={card.data.cells} marked={card.data.marked} onTap={canTap ? tap : undefined} disabled={pending} />
      {canTap && (
        <Button disabled={pending} onClick={() => tap(NOT_ON_CARD)}>
          {t('bingo.notOnCard')}
        </Button>
      )}
      <FormError>{error}</FormError>
    </div>
  );
}

/** The bingos so far (or of one question), with names; students hidden from leaderboards stay anonymous. */
export function BingoWinners({ session: s, participants, questionId }: { session: LiveSession; participants: readonly Participant[]; questionId?: string }) {
  const { t } = useTranslation();
  const winners = (s.game.bingo?.winners ?? []).filter((w) => !questionId || w.questionId === questionId);
  if (!winners.length) return null;
  const name = (uid: string) => {
    const p = participants.find((x) => x.uid === uid);
    return !p || p.anonymous ? t('live.anonymous') : p.displayName;
  };
  return (
    <p className={styles.bingoWinners} role="status">
      <PartyPopper size={28} aria-hidden="true" /> {t('bingo.winners', { names: winners.map((w) => (w.lines > 1 ? t('bingo.withLines', { name: name(w.uid), count: w.lines }) : name(w.uid))).join(', ') })}
    </p>
  );
}
