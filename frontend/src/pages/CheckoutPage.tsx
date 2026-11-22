import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  FileText,
  LockKeyhole,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  UserRound,
} from 'lucide-react';
import { ProductCover } from '../components/ProductCover';
import { Button, buttonClasses } from '../components/ui/Button';
import { Alert, PageLoader } from '../components/ui/Feedback';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getApiErrorMessage } from '../services/api';
import { orderService } from '../services/orders';
import type { Order } from '../types';
import { formatCurrency, formatDate } from '../utils/format';

const steps = [
  { label: 'Order', active: true },
  { label: 'UPI payment', active: false },
  { label: 'Verification', active: false },
];

export function CheckoutPage() {
  useDocumentTitle('Checkout');
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const autopay = searchParams.get('autopay') === '1';
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const createCache = useRef<{ key: string; promise: Promise<Order> } | null>(null);

  useEffect(() => {
    if (!productId) {
      setError('This checkout link is missing a guide.');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    const key = `${productId}:${attempt}`;
    if (!createCache.current || createCache.current.key !== key) {
      createCache.current = { key, promise: orderService.create(productId) };
    }

    createCache.current.promise
      .then((created) => {
        if (active) setOrder(created);
      })
      .catch((caught) => {
        if (active) setError(getApiErrorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId, attempt]);

  useEffect(() => {
    if (!autopay || !order) return;

    if (order.status === 'Paid' || order.accessStatus === 'Active') {
      navigate(`/dashboard/read/${order.productId}`, { replace: true });
      return;
    }

    if (order.payment) {
      navigate(`/payment-status/${order.id}`, { replace: true });
      return;
    }

    navigate(`/payment/${order.id}`, { replace: true });
  }, [autopay, navigate, order]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <PageLoader label="Preparing your order…" />
      </div>
    );
  }

  if (error || !order) {
    const alreadyOwned = error?.toLowerCase().includes('already own');

    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <ShoppingBag className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-slate-950">
            We could not start this order
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error ?? 'Something went wrong while preparing your checkout.'}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {alreadyOwned ? (
              <Link to="/dashboard/products" className={buttonClasses('primary', 'md')}>
                Open my library
              </Link>
            ) : (
              <Button onClick={() => setAttempt((current) => current + 1)}>Try again</Button>
            )}
            <Link to="/products" className={buttonClasses('outline', 'md')}>
              Back to guides
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const paymentPending = order.payment?.status === 'Pending';
  const alreadyPaid = order.status === 'Paid' || order.accessStatus === 'Active';

  const continueToPayment = () => {
    if (alreadyPaid) {
      navigate(`/dashboard/read/${order.productId}`);
      return;
    }

    if (order.payment) {
      navigate(`/payment-status/${order.id}`);
      return;
    }

    navigate(`/payment/${order.id}`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Link
        to={`/products/${order.productId}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Back to guide
      </Link>

      <div className="mt-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">Checkout</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-950">
          Review your order
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Your price is set by the store — no gateway fees, just the guide price.
        </p>
      </div>

      <ol className="mt-7 flex items-center gap-2 sm:gap-4" aria-label="Checkout progress">
        {steps.map((step, index) => (
          <li key={step.label} className="flex flex-1 items-center gap-2 sm:gap-3">
            <span
              className={
                step.active
                  ? 'flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white'
                  : 'flex size-7 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-400'
              }
            >
              {index + 1}
            </span>
            <span
              className={
                step.active
                  ? 'text-xs font-semibold text-slate-900'
                  : 'hidden text-xs font-medium text-slate-400 sm:block'
              }
            >
              {step.label}
            </span>
            {index < steps.length - 1 ? <span className="h-px flex-1 bg-slate-200" aria-hidden="true" /> : null}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-950">Your guide</h2>
            <div className="mt-4 flex gap-4">
              <ProductCover
                name={order.productName}
                src={order.coverImageUrl}
                className="aspect-[4/5] w-24 shrink-0 rounded-xl sm:w-28"
              />
              <div className="min-w-0 flex-1">
                <Link
                  to={`/products/${order.productId}`}
                  className="font-display text-base font-semibold leading-snug text-slate-950 underline-offset-4 hover:underline"
                >
                  {order.productName}
                </Link>
                <p className="mt-1.5 text-xs text-slate-500">Digital PDF guide</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    <FileText className="size-3" aria-hidden="true" />
                    PDF
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    <LockKeyhole className="size-3" aria-hidden="true" />
                    Private access
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    <BadgeCheck className="size-3" aria-hidden="true" />
                    Lifetime
                  </span>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-950">Buyer</h2>
            <div className="mt-4 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <UserRound className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>
            </div>
            <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] leading-5 text-slate-500">
              Access is tied to this account. Use the same account when checking payment status or
              opening your guide.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-950">Payment method</h2>
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/60 px-4 py-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-white text-brand-700 ring-1 ring-inset ring-brand-200">
                <QrCode className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-brand-950">UPI QR payment</p>
                <p className="text-[11px] text-brand-800/80">
                  GPay · PhonePe · Paytm · any UPI app. Verified manually.
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-5 text-slate-400">
              No card details are collected. We never ask for your UPI PIN or an OTP.
            </p>
          </section>
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft lg:sticky lg:top-24">
          <h2 className="text-sm font-semibold text-slate-950">Order summary</h2>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Guide</dt>
              <dd className="max-w-[55%] truncate text-right font-medium text-slate-800">
                {order.productName}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Order number</dt>
              <dd className="font-mono text-xs font-medium text-slate-700">{order.orderNumber}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500">Created</dt>
              <dd className="text-xs text-slate-600">{formatDate(order.createdAt)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <dt className="font-semibold text-slate-900">Total</dt>
              <dd className="font-display text-xl font-semibold text-slate-950">
                {formatCurrency(order.amount)}
              </dd>
            </div>
          </dl>

          {paymentPending ? (
            <Alert tone="warning" className="mt-4">
              A payment is already awaiting verification for this order.
            </Alert>
          ) : null}

          <Button size="lg" onClick={continueToPayment} className="mt-5 w-full">
            {alreadyPaid
              ? 'Read your guide'
              : paymentPending
                ? 'View payment status'
                : 'Continue to UPI payment'}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 px-3.5 py-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
            <p className="text-[11px] leading-5 text-slate-500">
              After you submit a UPI reference, the store owner verifies it before unlocking the PDF.
              Your payment is not auto-approved.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
