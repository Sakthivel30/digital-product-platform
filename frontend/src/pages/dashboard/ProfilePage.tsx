import { useState } from 'react';
import type { FormEvent } from 'react';
import { CalendarDays, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import { Field, FormError, FormSuccess, PasswordInput, inputClass } from '../../components/ui/Form';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { getApiErrorMessage } from '../../services/api';
import { authService } from '../../services/auth';
import { formatDate, initials } from '../../utils/format';

export function ProfilePage() {
  useDocumentTitle('Profile');
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSuccess, setNameSuccess] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleNameSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setNameError(null);
    setNameSuccess(null);

    if (name.trim().length < 2) {
      setNameError('Please enter your full name.');
      return;
    }

    setSavingName(true);

    try {
      await authService.updateProfile(name.trim());
      await refreshUser();
      setNameSuccess('Your name has been updated.');
      showToast('Profile updated.', 'success');
    } catch (caught) {
      setNameError(getApiErrorMessage(caught));
    } finally {
      setSavingName(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setPasswordError('Your new password must be at least 8 characters and include a letter and a number.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }

    setSavingPassword(true);

    try {
      await authService.changePassword({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('Your password has been changed.');
      showToast('Password changed successfully.', 'success');
    } catch (caught) {
      setPasswordError(getApiErrorMessage(caught));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Manage your account details and sign-in security."
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[0.8fr_1.2fr] xl:items-start">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-ink-950 font-display text-lg font-semibold text-brand-300">
              {initials(user?.name ?? 'U')}
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-semibold text-slate-950">{user?.name}</h2>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>

          <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-xs">
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-2 text-slate-400">
                <Mail className="size-3.5" aria-hidden="true" />
                Email
              </dt>
              <dd className="max-w-[60%] truncate font-medium text-slate-700">{user?.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-2 text-slate-400">
                <UserRound className="size-3.5" aria-hidden="true" />
                Account type
              </dt>
              <dd className="font-medium text-slate-700">{user?.role === 'Admin' ? 'Store admin' : 'Customer'}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="inline-flex items-center gap-2 text-slate-400">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                Joined
              </dt>
              <dd className="font-medium text-slate-700">{formatDate(user?.createdAt)}</dd>
            </div>
          </dl>

          <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3">
            <p className="flex items-start gap-2 text-[11px] leading-5 text-slate-500">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              Your email address is your sign-in identity and cannot be changed here.
            </p>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-sm font-semibold text-slate-950">Personal details</h2>
            <p className="mt-1 text-xs text-slate-500">This name appears on your orders and receipts.</p>

            <form onSubmit={handleNameSubmit} className="mt-5 space-y-4" noValidate>
              <FormError message={nameError} />
              <FormSuccess message={nameSuccess} />

              <Field label="Full name" htmlFor="profile-name" required>
                <input
                  id="profile-name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={inputClass}
                />
              </Field>

              <Field label="Email address" htmlFor="profile-email" hint="Email changes are not available yet.">
                <input
                  id="profile-email"
                  type="email"
                  value={user?.email ?? ''}
                  disabled
                  className={inputClass}
                />
              </Field>

              <div className="flex justify-end">
                <Button type="submit" loading={savingName}>
                  Save changes
                </Button>
              </div>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-sm font-semibold text-slate-950">Change password</h2>
            <p className="mt-1 text-xs text-slate-500">
              Use at least 8 characters with a letter and a number.
            </p>

            <form onSubmit={handlePasswordSubmit} className="mt-5 space-y-4" noValidate>
              <FormError message={passwordError} />
              <FormSuccess message={passwordSuccess} />

              <Field label="Current password" htmlFor="profile-current-password" required>
                <PasswordInput
                  id="profile-current-password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                />
              </Field>

              <Field label="New password" htmlFor="profile-new-password" required>
                <PasswordInput
                  id="profile-new-password"
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
              </Field>

              <Field label="Confirm new password" htmlFor="profile-confirm-password" required>
                <PasswordInput
                  id="profile-confirm-password"
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </Field>

              <div className="flex justify-end">
                <Button type="submit" variant="secondary" loading={savingPassword}>
                  Update password
                </Button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
