import { FormEvent, ReactNode, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Field, Notice, buttonPrimary, inputClass } from '../components/ui';
import { api, messageOf } from '../lib/api';
import { Session } from '../types';

function AuthShell({ title, footer, children }: { title: string; footer: ReactNode; children: ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <p className="text-xl font-bold tracking-tight">FrontRow</p>
        <h1 className="mt-8 text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-muted">Book seats for concerts, talks, matches and shows.</p>
        <div className="mt-8 rounded-2xl bg-card p-6">{children}</div>
        <p className="mt-6 text-center text-sm text-muted">{footer}</p>
      </div>
    </main>
  );
}

/** Shared submit logic: call the API, store the session, go where the user was heading. */
function useAuthSubmit(path: string) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(body: Record<string, string>) {
    setSubmitting(true);
    setError('');
    try {
      login(await api<Session>(path, { method: 'POST', body }));
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? '/', { replace: true });
    } catch (err) {
      setError(messageOf(err));
      setSubmitting(false);
    }
  }

  return { error, submitting, submit };
}

export function LoginPage() {
  const { user } = useAuth();
  const { error, submitting, submit } = useAuthSubmit('/api/auth/login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (user) return <Navigate to="/" replace />;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submit({ email, password });
  }

  return (
    <AuthShell
      title="Log in"
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-brand underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Email">
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Password">
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <button type="submit" disabled={submitting} className={buttonPrimary}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { user } = useAuth();
  const { error, submitting, submit } = useAuthSubmit('/api/auth/register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (user) return <Navigate to="/" replace />;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submit({ name, email, password });
  }

  return (
    <AuthShell
      title="Create an account"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Name">
          <input autoComplete="name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Email">
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </Field>
        <Field label="Password">
          <input type="password" autoComplete="new-password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
          <span className="text-xs font-normal text-muted">At least 6 characters</span>
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <button type="submit" disabled={submitting} className={buttonPrimary}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
