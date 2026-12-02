import type { TodayPart } from '../../app/today';
import { continueItems } from '../../catalog/today';

export const warmupsToday: TodayPart = {
  useItems: (ctx) => continueItems(ctx, 'warmup', { note: (_e, p) => ctx.t('today.tasksDone', { percent: p?.percent ?? 0 }) }),
};
