import { Suspense } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, LockKeyhole, QrCode } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PageLoader } from '../components/ui/Feedback';

const highlights = [
  { icon: QrCode, text: 'Pay in seconds with any UPI app' },
  { icon: BadgeCheck, text: 'A real person verifies every payment' },
  { icon: LockKeyhole, text: 'Your PDFs stay private to your account' },
];

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-ink-950 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
        <div className="absolute inset-0 bg-dot-grid" aria-hidden="true" />
        <div className="absolute -right-24 top-24 size-80 rounded-full bg-brand-500/20 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-24 -left-16 size-72 rounded-full bg-emerald-400/10 blur-3xl" aria-hidden="true" />

        <Link to="/" className="relative w-fit rounded-xl" aria-label="PageVault home">
          <BrandLogo dark showTagline />
        </Link>

        <div className="relative max-w-md">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-300">
            <span className="size-1.5 rounded-full bg-brand-400" aria-hidden="true" />
            Your private library
          </p>
          <h1 className="mt-5 font-display text-3xl font-semibold leading-tight text-white xl:text-4xl">
            Good guides give you a next step, not just information.
          </h1>
          <p className="mt-4 text-sm leading-6 text-white/60">
            Sign in to continue your purchase, check a payment, or open a guide you already own.
          </p>

          <ul className="mt-8 space-y-3">
            {highlights.map((highlight) => (
              <li key={highlight.text} className="flex items-center gap-3 text-sm text-white/70">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-brand-300">
                  <highlight.icon className="size-4" aria-hidden="true" />
                </span>
                {highlight.text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/35">
          All payments are verified manually. Access is granted only after approval.
        </p>
      </div>

      <div className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-4 py-5 sm:px-8">
          <Link to="/" className="rounded-xl lg:hidden" aria-label="PageVault home">
            <BrandLogo />
          </Link>
          <Link
            to="/"
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-900"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to store
          </Link>
        </div>

        <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-4 sm:px-8">
          <div className="w-full max-w-md animate-fade-up">
            <Suspense fallback={<PageLoader label="Loading…" />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
