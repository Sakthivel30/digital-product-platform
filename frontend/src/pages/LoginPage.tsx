import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, LockKeyhole } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Field, FormError, PasswordInput, inputClass } from '../components/ui/Form';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getApiErrorMessage } from '../services/api';
import { getRedirectPath } from '../utils/navigation';

export function LoginPage() {
  useDocumentTitle('Sign in');
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'Admin' ? '/admin' : '/dashboard'} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const auth = await login({ email: email.trim(), password });
      const fallback = auth.user.role === 'Admin' ? '/admin' : '/dashboard';
      navigate(getRedirectPath(location.state, fallback), { replace: true });
    } catch (caught) {
      setError(getApiErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <span className="flex size-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
        <LockKeyhole className="size-5" aria-hidden="true" />
      </span>

      <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
        Welcome back
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        Sign in to check a payment, keep shopping, or read a guide you own.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <FormError message={error} />

        <Field label="Email address" htmlFor="login-email" required>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </Field>

        <Field label="Password" htmlFor="login-password" required>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Your password"
          />
        </Field>

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Sign in
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        New to PageVault?{' '}
        <Link
          to="/register"
          state={location.state}
          className="font-semibold text-brand-700 underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>

      <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-[11px] leading-5 text-slate-500">
          Payments are verified by the store owner. If a payment is pending, its status will update
          after approval — no need to pay again.
        </p>
      </div>
    </div>
  );
}
