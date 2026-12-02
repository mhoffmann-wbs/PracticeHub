import { z } from 'zod';
import { idSchema } from './frontMatter.ts';

// Badges (content/badges.yml): name, description, icon and one rule from a fixed set, so new
// badges need no code. Kept apart from the YAML parsing in badges.ts so the app can use it.

const localized = z.strictObject({ en: z.string().trim().min(1), de: z.string().trim().min(1) });

/** Icons a badge can use (lucide icons the app maps by these names). */
export const BADGE_ICONS = ['award', 'trophy', 'medal', 'star', 'flame', 'zap', 'radio', 'layers', 'code', 'target', 'book-open', 'graduation-cap'] as const;

const count = z.number().int().min(1);

export const badgeRuleSchema = z.discriminatedUnion('type', [
  /** Completed items, of one content type or any. */
  z.strictObject({ type: z.literal('completed'), contentType: z.string().optional(), count }),
  /** Live quizzes taken part in to the end. */
  z.strictObject({ type: z.literal('live'), count }),
  /** Practice on this many days in a row (the best streak counts). */
  z.strictObject({ type: z.literal('streak'), days: count }),
  /** Every item of a series done (one named series, or any series). */
  z.strictObject({ type: z.literal('series'), series: idSchema.optional() }),
  /** A topic (one named topic, or any) answered at least `percent` % correct over at least `questions` quiz questions. */
  z.strictObject({ type: z.literal('topic'), topic: idSchema.optional(), percent: z.number().min(1).max(100), questions: count }),
  /** Total XP. */
  z.strictObject({ type: z.literal('xp'), xp: count }),
  /** Live games (step 27) played, or won by the player's team; of one mode or any. */
  z.strictObject({ type: z.literal('game'), mode: z.string().optional(), result: z.enum(['played', 'won']), count }),
]);

export const badgeSchema = z.strictObject({
  id: idSchema,
  icon: z.enum(BADGE_ICONS),
  name: localized,
  description: localized,
  rule: badgeRuleSchema,
});

export type BadgeRule = z.infer<typeof badgeRuleSchema>;
export type Badge = z.infer<typeof badgeSchema>;
