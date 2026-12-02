import type { TodayPart } from '../../app/today';
import { continueItems } from '../../catalog/today';
import { savedAttempt } from './player/session';

export const quizzesToday: TodayPart = {
  useItems: (ctx) =>
    continueItems(ctx, 'quiz', {
      include: (e, p) => !!savedAttempt(e.key) || (!!p && !p.completed && p.percent > 0),
      note: (e, p) => {
        const attempt = savedAttempt(e.key);
        return attempt
          ? ctx.t('today.attemptOpen', { answered: Object.keys(attempt.answers).length, total: attempt.questionIds.length })
          : ctx.t('today.percentDone', { percent: p?.percent ?? 0 });
      },
    }),
};
