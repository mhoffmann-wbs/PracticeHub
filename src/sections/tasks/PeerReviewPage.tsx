import { ClipboardCheck, Send } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { PageLoading } from '../../app/PageLoading';
import { usePageTitle } from '../../app/usePageTitle';
import { useSession } from '../../data/session';
import { MAX_PEER_COMMENT, type FileMeta, type Submission, type Task } from '../../data/taskModel';
import { loadFiles, savePeerReview, useMyPeerTargets, usePeerCopy, usePeerReviews } from '../../data/tasks';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { FormError } from '../../ui/Field';
import { Markdown } from '../../ui/Markdown';
import { useToast } from '../../ui/Toast';
import { useAction } from '../../ui/useAction';
import { AnswerView } from './parts';
import { BackToTasks } from './TaskPage';
import styles from './Tasks.module.css';

/** A student reviews a classmate's submission; the author doesn't see who wrote the review. */
export function PeerReviewPage() {
  const { t } = useTranslation();
  usePageTitle(t('tasks.peerTitle'));
  const { batchId = '', taskId = '', subId = '' } = useParams();
  const session = useSession();
  const uid = session.status === 'signedIn' ? session.user.uid : undefined;
  const targets = useMyPeerTargets(batchId, taskId, uid);
  const allowed = targets.status === 'ready' && targets.data.includes(subId);
  const copy = usePeerCopy(batchId, taskId, allowed ? subId : undefined);
  const task = session.status === 'signedIn' ? session.tasks?.find((x) => x.batchId === batchId && x.id === taskId) : undefined;
  if (session.status !== 'signedIn' || targets.status === 'loading' || (allowed && copy.status === 'loading')) return <PageLoading inline />;
  if (!allowed || !task || copy.status !== 'ready' || !copy.data) {
    return <EmptyState icon={<ClipboardCheck size={28} />} title={t('tasks.peerNotYours')} headingLevel={1} />;
  }
  const n = targets.status === 'ready' ? targets.data.indexOf(subId) + 1 : 1;
  return <PeerReview task={task} sub={{ batchId, taskId, id: subId, ...copy.data }} uid={session.user.uid} n={n} />;
}

type SubRef = Pick<Submission, 'batchId' | 'taskId' | 'id'>;

function PeerReview({ task, sub, uid, n }: { task: Task; sub: SubRef & { text: string; files: FileMeta[]; round: number }; uid: string; n: number }) {
  const { t } = useTranslation();
  const mine = usePeerReviews(sub, uid);
  return (
    <>
      <BackToTasks />
      <h1>{t('tasks.peerHeading', { title: task.title, n })}</h1>
      <div className={styles.stack}>
        <p className={styles.muted}>{t('tasks.peerIntro')}</p>
        <details>
          <summary>{t('tasks.prompt')}</summary>
          <Markdown source={task.body} />
        </details>
        <Card as="section" aria-labelledby="peer-answer-title">
          <h2 id="peer-answer-title">{t('tasks.answer')}</h2>
          <AnswerView text={sub.text} files={sub.files} load={() => loadFiles(sub, sub.round)} />
        </Card>
        {mine.status === 'ready' && <PeerForm key={mine.data[0]?.updatedAt ?? 0} sub={sub} existing={mine.data[0]?.comment} disabled={task.status !== 'published'} />}
      </div>
    </>
  );
}

function PeerForm({ sub, existing, disabled }: { sub: SubRef; existing: string | undefined; disabled: boolean }) {
  const { t } = useTranslation();
  const toast = useToast();
  const action = useAction();
  const [comment, setComment] = useState(existing ?? '');
  return (
    <Card as="section" aria-labelledby="peer-form-title">
      <h2 id="peer-form-title">{t('tasks.yourPeerReview')}</h2>
      <div className={styles.stack}>
        <label htmlFor="peer-comment" className="visually-hidden">
          {t('tasks.yourPeerReview')}
        </label>
        <textarea id="peer-comment" className={styles.textarea} value={comment} maxLength={MAX_PEER_COMMENT} onChange={(e) => setComment(e.target.value)} aria-describedby="peer-comment-hint" disabled={disabled} />
        <span id="peer-comment-hint" className={styles.muted}>
          {t('tasks.peerCommentHint')}
        </span>
        <FormError>{action.error}</FormError>
        <div>
          <Button
            variant="primary"
            icon={<Send size={16} />}
            disabled={disabled || action.pending || !comment.trim()}
            onClick={() => void action.run(() => savePeerReview(sub, comment, existing === undefined)).then((r) => r.ok && toast(t('tasks.peerSaved')))}
          >
            {existing === undefined ? t('tasks.sendPeer') : t('tasks.updatePeer')}
          </Button>
        </div>
      </div>
    </Card>
  );
}
