import { z } from 'zod';
import { badgeSchema, type Badge } from './badgeSchema.ts';
import type { Issue } from './issues.ts';
import type { Vocabulary } from './vocab.ts';
import { parseYaml } from './yaml.ts';

export const BADGES_FILE = 'badges.yml';

/** Parses badges.yml (optional: no file, no badges); checks ids are unique and topics are known. */
export function parseBadges(text: string | undefined, vocab: Vocabulary | undefined): { badges: Badge[]; issues: Issue[] } {
  if (text === undefined) return { badges: [], issues: [] };
  const result = parseYaml(text, z.array(badgeSchema), BADGES_FILE);
  const issues = [...result.issues];
  const badges = result.data ?? [];
  const seen = new Set<string>();
  badges.forEach((badge, i) => {
    if (seen.has(badge.id)) issues.push({ severity: 'error', file: BADGES_FILE, line: result.lineOf([i, 'id']), message: `duplicate id "${badge.id}"` });
    seen.add(badge.id);
    const { rule } = badge;
    if (rule.type === 'topic' && rule.topic && vocab && !vocab.topics.some((t) => t.id === rule.topic)) {
      issues.push({ severity: 'error', file: BADGES_FILE, line: result.lineOf([i, 'rule', 'topic']), message: `unknown topic "${rule.topic}" (see topics.yml)` });
    }
  });
  return { badges: issues.some((i) => i.severity === 'error') ? [] : badges, issues };
}
