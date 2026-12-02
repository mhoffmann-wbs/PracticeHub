// Which badges to celebrate (docs/plan/20-badge-celebration.md). Pure, so it can be tested.

/**
 * Badges earned since the page loaded that haven't been celebrated yet: `earned` is every badge
 * earned now (stored or met), `before` those stored when the page loaded. Badges met but not
 * stored yet at load count as new: nobody has seen them.
 */
export function toCelebrate(earned: readonly string[], before: ReadonlySet<string>, celebrated: ReadonlySet<string>): string[] {
  return earned.filter((id) => !before.has(id) && !celebrated.has(id));
}
