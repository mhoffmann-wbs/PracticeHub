import type { TodayPart } from '../../app/today';
import { continueItems } from '../../catalog/today';

export const materialsToday: TodayPart = {
  useItems: (ctx) => continueItems(ctx, 'material', { note: (_e, p) => ctx.t('today.percentRead', { percent: p?.percent ?? 0 }) }),
};
