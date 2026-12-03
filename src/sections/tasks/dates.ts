const pad = (n: number) => String(n).padStart(2, '0');

/** A value for <input type="datetime-local">, in local time. */
export function toLocalInput(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Date and time without an offset parse as local time; NaN when empty or invalid. */
export const fromLocalInput = (value: string) => (value ? new Date(value).getTime() : NaN);
