import { Copy, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Quiz } from '../../content/quiz/model';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { Input } from '../../ui/Field';
import { useToast } from '../../ui/Toast';
import { downloadQuiz, shareData, shareLink, SHARE_LINK_LIMIT } from './sources';
import styles from './Quizzes.module.css';

/** Share an own quiz as a link that carries the quiz, or as a file. */
export function ShareDialog({ quiz, source, onClose }: { quiz: Quiz; source: string; onClose: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const link = shareLink(source);
  const tooLong = shareData(source).length > SHARE_LINK_LIMIT;
  return (
    <Dialog open onClose={onClose} title={t('quiz.shareTitle', { title: quiz.meta.title })}>
      <p>{t('quiz.shareIntro')}</p>
      {tooLong && <p className={styles.warning}>{t('quiz.shareTooLong')}</p>}
      <Input readOnly value={link} aria-label={t('quiz.shareLink')} onFocus={(e) => e.currentTarget.select()} />
      <div className={styles.toolbar} style={{ marginTop: 'var(--space-3)' }}>
        <Button
          variant="primary"
          icon={<Copy size={16} />}
          onClick={() =>
            void navigator.clipboard.writeText(link).then(
              () => toast(t('quiz.linkCopied'), 'success'),
              () => undefined,
            )
          }
        >
          {t('quiz.copyLink')}
        </Button>
        <Button icon={<Download size={16} />} onClick={() => downloadQuiz(quiz)}>
          {t('quiz.download')}
        </Button>
      </div>
      <p className={styles.muted}>{t('quiz.shareAnswersNote')}</p>
      <p className={styles.muted}>{t('quiz.shareLibraryNote')}</p>
    </Dialog>
  );
}
