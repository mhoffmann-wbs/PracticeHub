/** The link students open (or scan) to land in a live session; signing in first keeps them on it. */
export function liveJoinUrl(sessionId: string): string {
  return `${location.origin}${location.pathname}#/live/${sessionId}`;
}
