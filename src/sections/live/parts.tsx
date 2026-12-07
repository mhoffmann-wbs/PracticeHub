import { Check, EyeOff, Eye, FileQuestion, RotateCw, ThumbsUp, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { LeaderboardEntry } from '../../content/quiz/live';
import { askQuestion, deleteLiveSession, moderateQuestion, upvoteQuestion, useQna, watchReactions } from '../../data/liveSessions';
import type { LiveSession } from '../../data/liveModel';
import { Button } from '../../ui/Button';
import { useConfirm } from '../../ui/Confirm';
import { EmptyState } from '../../ui/EmptyState';
import { FormError } from '../../ui/Field';
import { useAction } from '../../ui/useAction';
import styles from './Live.module.css';
import { PersonName } from '../../ui/PersonName';

const points = (n: number, lang: string) => n.toLocaleString(lang);

/** The session's quiz isn't in this copy of the app's content (removed, or not deployed yet). */
export function QuizMissing() {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={<FileQuestion size={28} />}
      title={t('live.quizMissing')}
      headingLevel={1}
      action={
        <Button icon={<RotateCw size={16} />} onClick={() => location.reload()}>
          {t('live.reload')}
        </Button>
      }
    >
      <p>{t('live.quizMissingHint')}</p>
    </EmptyState>
  );
}

/** The host deletes a session and its results, after asking; `onDeleted` runs once it's gone. */
export function DeleteSessionButton({ session, onDeleted }: { session: LiveSession; onDeleted?: () => void }) {
  const { t } = useTranslation();
  const { pending, error, run } = useAction();
  const confirm = useConfirm();
  const remove = async () => {
    if (!(await confirm(t('live.confirmDelete', { title: session.title }), { confirmLabel: t('ui.delete'), danger: true }))) return;
    void run(() => deleteLiveSession(session)).then((r) => r.ok && onDeleted?.());
  };
  return (
    <>
      <Button size="s" variant="ghost" icon={<Trash2 size={16} />} onClick={remove} disabled={pending}>
        {t('live.delete')}
      </Button>
      <FormError>{error}</FormError>
    </>
  );
}

/** The top of the standings; the first three as a podium when `podium`. */
export function Leaderboard({ entries, podium, highlight }: { entries: readonly LeaderboardEntry[]; podium?: boolean; highlight?: number }) {
  const { t, i18n } = useTranslation();
  if (!entries.length) return <p className={styles.muted}>{t('live.noLeaderboard')}</p>;
  const top = podium ? entries.filter((e) => e.rank <= 3).slice(0, 3) : [];
  const rest = entries.slice(top.length);
  return (
    <div className={styles.leaderboard}>
      {top.length > 0 && (
        <ol className={styles.podium} aria-label={t('live.podium')}>
          {top.map((e, i) => (
            <li key={`${e.name}-${i}`} data-place={i + 1}>
              <span className={styles.podiumRank}>{e.rank}</span>
              <span className={styles.podiumName}>
                <PersonName name={e.name} guest={e.guest} />
              </span>
              <span>{t('live.points', { points: points(e.points, i18n.language) })}</span>
            </li>
          ))}
        </ol>
      )}
      {rest.length > 0 && (
        <ol className={styles.standings} aria-label={t('live.leaderboard')}>
          {rest.map((e, i) => (
            <li key={`${e.name}-${i}`} data-me={highlight === e.rank || undefined}>
              <span className={styles.rank}>{e.rank}</span>
              <span className={styles.grow}>
                <PersonName name={e.name} guest={e.guest} />
              </span>
              <span>{points(e.points, i18n.language)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Anonymous questions to the host: students ask and upvote; the host marks them answered or hides them. */
export function QnaPanel({ sessionId, mode, uid, canAsk }: { sessionId: string; mode: 'host' | 'student' | 'projector'; uid?: string; canAsk?: boolean }) {
  const { t } = useTranslation();
  const qna = useQna(sessionId, true, mode !== 'student');
  const { pending, error, run } = useAction();
  const [text, setText] = useState('');
  const questions = qna.status === 'ready' ? qna.data.filter((q) => mode === 'host' || !q.hidden) : [];

  const ask = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    void run(() => askQuestion(sessionId, text)).then((r) => r.ok && setText(''));
  };

  return (
    <section className={styles.qna} aria-labelledby={`qna-${mode}`}>
      <h2 id={`qna-${mode}`}>{t('live.qna')}</h2>
      {mode === 'student' && canAsk && (
        <form onSubmit={ask} className={styles.askForm}>
          <label className="visually-hidden" htmlFor="qna-text">
            {t('live.askLabel')}
          </label>
          <textarea id="qna-text" value={text} maxLength={300} rows={2} placeholder={t('live.askPlaceholder')} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" size="s" disabled={pending || !text.trim()}>
            {t('live.ask')}
          </Button>
        </form>
      )}
      <FormError>{error}</FormError>
      {qna.status === 'ready' && questions.length === 0 && <p className={styles.muted}>{t('live.noQuestions')}</p>}
      <ul className={styles.qnaList}>
        {questions.map((q) => (
          <li key={q.id} data-answered={q.answered || undefined} data-hidden={q.hidden || undefined}>
            <p>{q.text}</p>
            <div className={styles.qnaMeta}>
              {mode === 'student' && uid ? (
                <Button
                  size="s"
                  variant="ghost"
                  icon={<ThumbsUp size={16} />}
                  aria-pressed={q.voters.includes(uid)}
                  disabled={pending || q.voters.includes(uid)}
                  onClick={() => void run(() => upvoteQuestion(sessionId, q.id))}
                  aria-label={t('live.upvote', { count: q.votes })}
                >
                  {q.votes}
                </Button>
              ) : (
                <span>
                  <ThumbsUp size={16} aria-hidden="true" /> {q.votes}
                </span>
              )}
              {q.answered && <span className={styles.muted}>{t('live.answered')}</span>}
              {mode === 'host' && (
                <>
                  <Button size="s" variant="ghost" icon={<Check size={16} />} onClick={() => void run(() => moderateQuestion(sessionId, q.id, { answered: !q.answered }))}>
                    {q.answered ? t('live.markOpen') : t('live.markAnswered')}
                  </Button>
                  <Button
                    size="s"
                    variant="ghost"
                    icon={q.hidden ? <Eye size={16} /> : <EyeOff size={16} />}
                    onClick={() => void run(() => moderateQuestion(sessionId, q.id, { hidden: !q.hidden }))}
                  >
                    {q.hidden ? t('live.show') : t('live.hide')}
                  </Button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface Floating {
  key: string;
  emoji: string;
  left: number;
}

/** Reactions float up the projector as students send them. */
export function FloatingReactions({ sessionId }: { sessionId: string }) {
  const [floating, setFloating] = useState<Floating[]>([]);

  useEffect(() => {
    const seen = new Map<string, number>();
    const since = Date.now() - 5000;
    // Each batch of emoji leaves after its animation, also when more arrive meanwhile.
    const timers = new Set<number>();
    const stop = watchReactions(sessionId, (reactions) => {
      const fresh: Floating[] = [];
      for (const r of reactions) {
        if (r.at === null || r.at <= (seen.get(r.id) ?? since)) continue;
        seen.set(r.id, r.at);
        fresh.push({ key: `${r.id}-${r.at}`, emoji: r.emoji, left: 5 + Math.random() * 85 });
      }
      if (!fresh.length) return;
      setFloating((f) => [...f, ...fresh].slice(-40));
      const id = window.setTimeout(() => {
        timers.delete(id);
        setFloating((f) => f.filter((x) => !fresh.includes(x)));
      }, 3500);
      timers.add(id);
    });
    return () => {
      stop();
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [sessionId]);

  return (
    <div className={styles.reactions} aria-hidden="true">
      {floating.map((f) => (
        <span key={f.key} style={{ left: `${f.left}%` }}>
          {f.emoji}
        </span>
      ))}
    </div>
  );
}
