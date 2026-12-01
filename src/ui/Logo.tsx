// The PracticeHub mark: a hub with three connected nodes. Kept in sync with public/favicon.svg.
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <g stroke="var(--accent-ink)" strokeWidth="2.2" strokeLinecap="round">
        <line x1="16" y1="16" x2="16" y2="8" />
        <line x1="16" y1="16" x2="9" y2="21" />
        <line x1="16" y1="16" x2="23" y2="21" />
      </g>
      <g fill="var(--accent-ink)">
        <circle cx="16" cy="16" r="3.6" />
        <circle cx="16" cy="7.5" r="2.6" />
        <circle cx="8.6" cy="21.4" r="2.6" />
        <circle cx="23.4" cy="21.4" r="2.6" />
      </g>
    </svg>
  );
}
