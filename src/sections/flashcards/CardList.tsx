import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CardsItem } from '../../content/cards/model';
import { Checkbox } from '../../ui/Field';
import { Markdown } from '../../ui/Markdown';
import { ReportButton } from '../reports/ReportButton';
import { packImages } from './images';
import styles from './Flashcards.module.css';

/** Every card of the chosen subtopics with its answer, one list per subtopic, as the prep apps show a deck. */
export function CardList({ item, subtopics, onDone }: { item: CardsItem; subtopics: readonly string[]; onDone: () => void }) {
  const { t } = useTranslation();
  const [showAnswers, setShowAnswers] = useState(true);
  const shown = item.subtopics.filter((s) => subtopics.includes(s.id));
  const count = shown.reduce((n, s) => n + s.cards.length, 0);

  return (
    <>
      <div className={styles.sessionBar}>
        <button type="button" className={styles.leave} onClick={onDone}>
          <ArrowLeft size={16} aria-hidden="true" /> {t('cards.stop')}
        </button>
        <h1 className={styles.sessionTitle}>{shown.length === 1 ? shown[0]!.title : item.title}</h1>
        <p className={styles.muted}>{shown.length === 1 ? `${item.title} · ${t('cards.listCount', { count })}` : t('cards.listCount', { count })}</p>
      </div>
      <div className={styles.browseOptions}>
        <Checkbox label={t('cards.showAnswers')} checked={showAnswers} onChange={(e) => setShowAnswers(e.target.checked)} />
      </div>
      {shown.map((s) => (
        <section key={s.id} aria-labelledby={shown.length > 1 ? `list-${s.id}` : undefined} className={styles.listSubtopic}>
          {shown.length > 1 && (
            <h2 id={`list-${s.id}`}>
              {s.group && <span className={styles.muted}>{s.group} › </span>}
              {s.title}
            </h2>
          )}
          <ol className={styles.cardList}>
            {s.cards.map((card) => (
              <li key={card.id} className={styles.listCard}>
                <div className={styles.listQuestion}>
                  <Markdown source={card.front} images={packImages(item)} />
                </div>
                {showAnswers ? (
                  <div className={styles.listAnswer}>
                    <Markdown source={card.back} images={packImages(item)} />
                  </div>
                ) : (
                  <details className={styles.listAnswer}>
                    <summary>{t('cards.showAnswer')}</summary>
                    <Markdown source={card.back} images={packImages(item)} />
                  </details>
                )}
                <ReportButton contentKey={item.key} itemId={card.id} excerpt={card.front} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
