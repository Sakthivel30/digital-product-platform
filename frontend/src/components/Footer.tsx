import { Link } from 'react-router-dom';
import { LockKeyhole, QrCode, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <BrandLogo showTagline />
            <p className="mt-5 max-w-sm text-sm leading-6 text-slate-500">
              Practical PDF guides for building skills, side income, and better systems.
              Pay with UPI, get verified by a real person, and read securely online.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-500">
                <ShieldCheck className="size-3.5 text-brand-600" aria-hidden="true" />
                Private PDF storage
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-500">
                <QrCode className="size-3.5 text-brand-600" aria-hidden="true" />
                UPI payments
              </span>
            </div>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Explore</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/products" className="text-slate-600 transition hover:text-slate-950">
                  All guides
                </Link>
              </li>
              <li>
                <Link to="/#how-it-works" className="text-slate-600 transition hover:text-slate-950">
                  How it works
                </Link>
              </li>
              <li>
                <Link to="/#faq" className="text-slate-600 transition hover:text-slate-950">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Your account</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/login" className="text-slate-600 transition hover:text-slate-950">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-slate-600 transition hover:text-slate-950">
                  Create account
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-slate-600 transition hover:text-slate-950">
                  My library
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} PageVault. All rights reserved.</p>
          <p className="inline-flex items-center gap-1.5">
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            Every payment is manually verified before PDF access is granted.
          </p>
        </div>
      </div>
    </footer>
  );
}
