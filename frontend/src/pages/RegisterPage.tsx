import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Circle, UserRoundPlus } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Field, FormError, PasswordInput, inputClass } from '../components/ui/Form';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getApiErrorMessage } from '../services/api';
import { cn } from '../utils/cn';
import { getRedirectPath } from '../utils/navigation';

const passwordChecks = [
  { label: 'At least 8 characters', test: (value: string) => value.length >= 8 },
  { label: 'Contains a letter and a number', test: (value: string) => /[A-Za-z]/.test(value) && /\d/.test(value) },
];

export function RegisterPage() {
  useDocumentTitle('Create account');
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'Admin' ? '/admin' : '/dashboard'} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }

    if (!passwordChecks.every((check) => check.test(password))) {
      setError('Your password must be at least 8 characters and include a letter and a number.');
      return;
    }

    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      const auth = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        confirmPassword,
      });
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
        <UserRoundPlus className="size-5" aria-hidden="true" />
      </span>

      <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
        Create your account
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        Your account is where approved guides live. It takes less than a minute.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <FormError message={error} />

        <Field label="Full name" htmlFor="register-name" required>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            className={inputClass}
          />
        </Field>

        <Field label="Email address" htmlFor="register-email" required>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className={inputClass}
          />
        </Field>

        <Field label="Password" htmlFor="register-password" required>
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Create a password"
          />
        </Field>

        <div className="space-y-1.5">
          {passwordChecks.map((check) => {
            const passed = check.test(password);
            return (
              <p
                key={check.label}
                className={cn(
                  'flex items-center gap-2 text-[11px] font-medium',
                  passed ? 'text-emerald-600' : 'text-slate-400',
                )}
              >
                {passed ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Circle className="size-3.5" aria-hidden="true" />
                )}
                {check.label}
              </p>
            );
          })}
        </div>

        <Field label="Confirm password" htmlFor="register-confirm" required>
          <PasswordInput
            id="register-confirm"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Repeat your password"
          />
        </Field>

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Create account
          <ArrowRight className="size-4" aria-hidden="true" />
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link
          to="/login"
          state={location.state}
          className="font-semibold text-brand-700 underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>

      <p className="mt-6 text-center text-[11px] leading-5 text-slate-400">
        By creating an account you can purchase guides, track payments, and access your private
        library.
      </p>
    </div>
  );
}
