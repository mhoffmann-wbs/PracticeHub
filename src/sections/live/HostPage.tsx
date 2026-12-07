import { ArrowRight, CircleStop, MonitorPlay, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { usePageTitle } from '../../app/usePageTitle';
import { formatCountdown } from '../../catalog/assignmentText';
import { isAnswerable } from '../../content/quiz/model';
import { closesAtLocal } from '../../data/liveModel';
import { Button } from '../../ui/Button';
import { useConfirm } from '../../ui/Confirm';
import { FormError } from '../../ui/Field';
import { useSession } from '../../data/session';
import { Card } from '../../ui/Card';
import { useNow } from '../../ui/useNow';
import { InlineMarkdown } from '../quizzes/player/inputs';
import { EXTEND_SEC, HostFrame, type HostActions, type HostContext } from './HostFrame';
import { questionOf } from './hostScoring';
import { phaseKey, useActionLabel } from './labels';
import { HostPanels } from './HostPanels';
import { OpenAvCard } from './Moderation';
import { LiveAv } from './av/LiveAv';
import styles from './Live.module.css';

/** Controls for the host's own laptop or phone: the steps, time, who hasn't answered, Q&A. */
export function HostPage() {
  const { sessionId = '' } = useParams();
  return <HostFrame sessionId={sessionId}>{(ctx, actions) => <Controls ctx={ctx} actions={actions} />}</HostFrame>;
}

function Controls({ ctx, actions }: { ctx: HostContext; actions: HostActions }) {
  const { t } = useTranslation();
  const { session: s } = ctx;
  usePageTitle(t('live.hostTitle', { title: s.title }));
  const now = useNow(500);
  const label = useActionLabel(actions.next, s);
  const q = questionOf(ctx.item, s.questionId);
  const deadline = closesAtLocal(s);

  const session = useSession();
  const myName = session.status === 'signedIn' ? session.profile?.displayName || session.user.displayName : '';

  const confirm = useConfirm();
  const end = async () => {
    if (await confirm(t('live.confirmEnd'), { confirmLabel: t('ui.end'), danger: true })) actions.end();
  };

  return (
    <LiveAv session={s} name={myName || t('liveAv.host')} host>
      <h1>{s.title}</h1>
      <p className={styles.muted}>
        {t(phaseKey(s.phase))} · {t('live.joined', { count: ctx.participants.length })} ·{' '}
        <Link to={`/live/${s.id}/present`} target="_blank" rel="noopener">
          <MonitorPlay size={14} aria-hidden="true" /> {t('live.presenterView')}
        </Link>
        {s.phase === 'ended' && (
          <>
            {' · '}
            <Link to={`/live/${s.id}/results`}>{t('live.toResults')}</Link>
          </>
        )}
      </p>

      <Card as="section" aria-labelledby="host-now" className={styles.hostCard}>
        <h2 id="host-now">
          {q ? (
            <>
              {t('quiz.counter', { n: s.questionIndex + 1, total: s.questionIds.length })}: <InlineMarkdown text={q.title} />
            </>
          ) : (
            t(phaseKey(s.phase))
          )}
        </h2>
        {q && isAnswerable(q) && (s.phase === 'open' || s.phase === 'closed') && (
          <p>
            {deadline !== null && (
              <>
                <span role="timer" className={styles.countdownSmall}>
                  {formatCountdown(Math.max(0, deadline - now))}
                </span>{' '}
                ·{' '}
              </>
            )}
            {t('live.answeredBy', { answered: ctx.responses.length, total: ctx.participants.length })}
          </p>
        )}
        <div className={styles.hostButtons}>
          {actions.next && actions.next.kind !== 'end' && (
            <Button variant="primary" icon={<ArrowRight size={18} />} onClick={actions.advance} disabled={actions.pending}>
              {label}
            </Button>
          )}
          {s.phase === 'open' && q && isAnswerable(q) && (
            <Button icon={<Plus size={18} />} onClick={actions.extend} disabled={actions.pending || s.questionTimeSec === null}>
              {t('live.extend', { seconds: EXTEND_SEC })}
            </Button>
          )}
          {s.phase !== 'ended' && (
            <Button variant={s.phase === 'final' ? 'primary' : 'ghost'} icon={<CircleStop size={18} />} onClick={end} disabled={actions.pending}>
              {t('live.action.end')}
            </Button>
          )}
        </div>
        <FormError>{actions.error}</FormError>
        <p className={styles.muted}>{t('live.keyboardHint')}</p>
      </Card>

      <OpenAvCard session={s} />
      <HostPanels ctx={ctx} actions={actions} />
    </LiveAv>
  );
}
