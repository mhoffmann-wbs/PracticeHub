// Problems found while building content. Reported as "file:line: message"; any error fails
// the build and `npm run content:check`.
export interface Issue {
  severity: 'error' | 'warning';
  /** Path relative to content/, e.g. "materials/links.md". */
  file: string;
  line?: number;
  message: string;
}

export function formatIssue(issue: Issue): string {
  const where = issue.line ? `${issue.file}:${issue.line}` : issue.file;
  return `${where}: ${issue.severity === 'warning' ? 'warning: ' : ''}${issue.message}`;
}

export const hasErrors = (issues: readonly Issue[]) => issues.some((i) => i.severity === 'error');
