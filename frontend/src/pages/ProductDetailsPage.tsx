import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  Clock3,
  FileText,
  LockKeyhole,
  ShieldCheck,
  UserRoundCheck,
} from 'lucide-react';
import { ProductCover } from '../components/ProductCover';
import { Button, buttonClasses } from '../components/ui/Button';
import { Alert } from '../components/ui/Feedback';
import { useAsyncData } from '../hooks/useAsyncData';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { productService } from '../services/products';
import type { AccessCheck } from '../types';
import { formatCurrency, formatDate, parseLines } from '../utils/format';

export function ProductDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: product, loading, error, reload } = useAsyncData(
    () => (id ? productService.get(id) : Promise.reject(new Error('Missing guide id.'))),
    [id],
  );
  const [access, setAccess] = useState<AccessCheck | null>(null);

  useDocumentTitle(product?.name ?? 'Guide details');

  useEffect(() => {
    setAccess(null);
    if (!id || !user) return;

    let active = true;
    productService
      .checkAccess(id)
      .then((result) => {
        if (active) setAccess(result);
      })
      .catch(() => {
        if (active) setAccess(null);
      });

    return () => {
      active = false;
    };
  }, [id, user]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="aspect-[4/5] w-full max-w-sm animate-pulse rounded-3xl bg-slate-100" />
          <div className="space-y-4">
            <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-slate-100" />
            <div className="h-24 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-12 w-40 animate-pulse rounded-xl bg-slate-100" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <BookOpen className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-slate-950">
            This guide is not available
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {error ?? 'The guide may have been removed or is no longer published.'}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={reload} className={buttonClasses('outline', 'md')}>
              Try again
            </button>
            <Link to="/products" className={buttonClasses('primary', 'md')}>
              Back to the library
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const included = parseLines(product.whatsIncluded);
  const benefits = parseLines(product.benefits);
  const hasAccess = access?.hasAccess === true;

  const startPurchase = () => {
    if (hasAccess) {
      navigate(`/dashboard/read/${product.id}`);
      return;
    }

    if (!user) {
      navigate('/login', {
        state: { from: { pathname: `/checkout/${product.id}`, search: '' } },
      });
      return;
    }

    navigate(`/checkout/${product.id}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
        <Link to="/" className="transition hover:text-slate-700">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link to="/products" className="transition hover:text-slate-700">
          Guides
        </Link>
        <span aria-hidden="true">/</span>
        <span className="max-w-[16rem] truncate text-slate-600">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14">
        <div>
          <div className="lg:sticky lg:top-24">
            <ProductCover
              name={product.name}
              src={product.coverImageUrl}
              className="aspect-[4/5] w-full max-w-md rounded-3xl shadow-soft"
              priority
            />

            <div className="mt-5 grid max-w-md grid-cols-3 gap-2">
              {[
                { icon: FileText, label: 'PDF guide' },
                { icon: LockKeyhole, label: 'Private access' },
                { icon: Clock3, label: 'Lifetime' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-3 text-center"
                >
                  <item.icon className="size-4 text-brand-700" aria-hidden="true" />
                  <span className="text-[11px] font-medium text-slate-600">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-brand-800 ring-1 ring-inset ring-brand-200">
              <BookOpen className="size-3" aria-hidden="true" />
              Digital PDF
            </span>
            {hasAccess ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <CheckCircle2 className="size-3" aria-hidden="true" />
                You own this
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl">
            {product.name}
          </h1>

          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 sm:text-base">
            {product.description}
          </p>

          <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-2 border-y border-slate-200 py-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Price</p>
              <p className="mt-1 font-display text-3xl font-semibold text-slate-950">
                {formatCurrency(product.price)}
              </p>
            </div>
            <p className="pb-1 text-xs text-slate-500">One-time payment · No subscription</p>
            <p className="ml-auto pb-1 text-xs text-slate-400">Updated {formatDate(product.updatedAt)}</p>
          </div>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-950">
                  {hasAccess ? 'Your access is active' : 'Pay with UPI · verified manually'}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {hasAccess
                    ? 'Open the secure reader from your private library.'
                    : 'After payment, submit your UPI reference. Access unlocks once the store owner approves it.'}
                </p>
              </div>
              <Button size="lg" onClick={startPurchase} className="shrink-0">
                {hasAccess ? 'Read your guide' : 'Get this guide'}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>

            {!user ? (
              <p className="mt-3 text-[11px] text-slate-400">
                You will be asked to sign in or create an account before checkout.
              </p>
            ) : null}
          </div>

          {benefits.length > 0 ? (
            <section className="mt-10">
              <h2 className="font-display text-lg font-semibold text-slate-950">Why this guide helps</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {benefits.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-600"
                  >
                    <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />
                    {benefit}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {included.length > 0 ? (
            <section className="mt-10">
              <h2 className="font-display text-lg font-semibold text-slate-950">What is included</h2>
              <ul className="mt-4 space-y-2.5">
                {included.map((item) => (
                  <li key={item} className="flex gap-2.5 text-sm leading-6 text-slate-600">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="mt-10 grid gap-3 sm:grid-cols-2">
            <div className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-slate-500" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-slate-800">Manual verification</p>
                <p className="mt-0.5 text-[11px] leading-5 text-slate-500">
                  A real person checks every UPI payment before unlocking access.
                </p>
              </div>
            </div>
            <div className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
              <UserRoundCheck className="mt-0.5 size-5 shrink-0 text-slate-500" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-slate-800">Tied to your account</p>
                <p className="mt-0.5 text-[11px] leading-5 text-slate-500">
                  Access follows your account, not a shareable public link.
                </p>
              </div>
            </div>
          </div>

          {access?.accessStatus === 'Revoked' ? (
            <Alert tone="warning" title="Previous access was revoked" className="mt-6">
              <p>
                This guide's access was previously revoked. If you think this is a mistake, contact
                support with your order number before paying again.
              </p>
            </Alert>
          ) : null}

          <div className="mt-8">
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Back to all guides
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
