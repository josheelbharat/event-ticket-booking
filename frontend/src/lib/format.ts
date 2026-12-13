export function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

const dateTimeFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const monthFormat = new Intl.DateTimeFormat('en-IN', { month: 'short' });

export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso));
export const dayOfMonth = (iso: string) => new Date(iso).getDate();
export const monthShort = (iso: string) => monthFormat.format(new Date(iso));
export const plural = (count: number, word: string) => (count === 1 ? word : `${word}s`);

/** Converts an ISO date to the "YYYY-MM-DDTHH:mm" value a datetime-local input expects. */
export function toDateTimeInput(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
