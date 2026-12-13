import { ReactNode, useEffect, useState } from 'react';

const inputBase =
  'rounded-xl border border-line bg-card px-3 py-2.5 text-base font-normal text-ink placeholder:text-muted';
export const inputClass = `w-full ${inputBase}`;
/** Same look without the full width, for small inline inputs. */
export const inputInline = inputBase;

const buttonBase =
  'inline-flex items-center justify-center whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45';
export const buttonPrimary = `${buttonBase} bg-brand text-brand-ink hover:opacity-90`;
export const buttonQuiet = `${buttonBase} border border-line bg-card text-ink hover:border-ink`;
export const buttonDanger = `${buttonBase} border border-danger/40 bg-card text-danger hover:bg-danger/10`;

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

export function Notice({ tone, children }: { tone: 'success' | 'error'; children: ReactNode }) {
  const colours = tone === 'error' ? 'bg-danger/10 text-danger' : 'bg-success/10 text-success';
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ${colours}`}>
      {children}
    </p>
  );
}

/** Loading text that explains the free server's wake-up delay if it takes a while. */
export function Loading({ label }: { label: string }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div role="status" className="py-16 text-center text-muted">
      <p>{label}</p>
      {slow && <p className="mt-2 text-sm">The server may be waking up. On the free plan this can take up to a minute.</p>}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <p className="mt-1 text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
