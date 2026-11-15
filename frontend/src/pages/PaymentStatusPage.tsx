import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  FileCheck2,
  Hourglass,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { ProductCover } from '../components/ProductCover';
import { buttonClasses } from '../components/ui/Button';
import { Alert, PageLoader } from '../components/ui/Feedback';
import { CopyButton } from '../components/ui/CopyButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { orderService } from '../services/orders';
import { formatCurrency, formatDateTime } from '../utils/format';
import { cn } from '../utils/cn';

export function PaymentStatusPage() {
  useDocumentTitle('Payment status');
  const { orderId } = useParams<{ orderId: string }>();
  const { data: order, loading, error, reload } = useAsyncData(
    () => (orderId ? orderService.get(orderId) : Promise.reject(new Error('Missing order id.'))),
    [orderId],
  );

  useEffect(() => {
    if (!order || order.status !== 'Pending') return;
    const timer = window.setInterval(reload, 20000);
    return () => window.clearInterval(timer);
  }, [order?.status, reload]);

  if (loading && !order) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <PageLoader label="Checking your payment status…" />
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <AlertCircle className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-slate-950">
            We could not load this order
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{error}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={reload} className={buttonClasses('primary', 'md')}>
              Try again
            </button>
            <Link to="/dashboard/orders" className={buttonClasses('outline', 'md')}>
              My orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!order) return null;

  const payment = order.payment;
  const pending = payment?.status === 'Pending' || order.status === 'Pending';
  const paid = order.status === 'Paid';
  const rejected = order.status === 'Rejected' || payment?.status === 'Rejected';
  const hasAccess = order.accessStatus === 'Active';

  const banner = paid
    ? {
        icon: CheckCircle2,
        wrapper: 'border-emerald-200 bg-emerald-50',
        iconClass: 'bg-white text-emerald-600 ring-emerald-200',
        eyebrow: 'Payment approved',
        title: 'Your guide is unlocked.',
        description: 'Access is active on your account. Open it in the secure reader whenever you like.',
        eyebrowClass: 'text-emerald-700',
      }
    : rejected
      ? {
          icon: XCircle,
          wrapper: 'border-rose-200 bg-rose-50',
          iconClass: 'bg-white text-rose-600 ring-rose-200',
          eyebrow: 'Payment rejected',
          title: 'This payment was not approved.',
          description:
            'Access stays locked. Review the reason below, then contact support or start a fresh order.',
          eyebrowClass: 'text-rose-700',
        }
      : payment
        ? {
            icon: Clock3,
            wrapper: 'border-amber-200 bg-amber-50',
            iconClass: 'bg-white text-amber-600 ring-amber-200',
            eyebrow: 'Awaiting verification',
            title: 'Your payment is being reviewed.',
            description:
              'The store owner manually checks UPI payments. This page refreshes automatically while it is pending.',
            eyebrowClass: 'text-amber-700',
          }
        : {
            icon: Hourglass,
            wrapper: 'border-slate-200 bg-slate-50',
            iconClass: 'bg-white text-slate-500 ring-slate-200',
            eyebrow: 'Payment not submitted',
            title: 'This order is still waiting for a UPI reference.',
            description: 'Open the payment page to scan the QR and submit your transaction ID.',
            eyebrowClass: 'text-slate-600',
          };

  const BannerIcon = banner.icon;

  const timeline = [
    {
      label: 'Order placed',
      detail: formatDateTime(order.createdAt),
      state: 'done' as const,
    },
    {
      label: 'Payment submitted',
      detail: payment ? formatDateTime(payment.submittedAt) : 'Not submitted yet',
      state: payment ? ('done' as const) : ('current' as const),
    },
    {
      label: 'Payment verification',
      detail: paid
        ? `Approved ${formatDateTime(payment?.verifiedAt)}`
        : rejected
          ? `Rejected ${formatDateTime(payment?.verifiedAt)}`
          : payment
            ? 'Waiting for the store owner'
            : 'Starts after you submit a reference',
      state: paid ? ('done' as const) : rejected ? ('failed' as const) : payment ? ('current' as const) : ('upcoming' as const),
    },
    {
      label: 'Guide access',
      detail: hasAccess
        ? 'Active — ready to read'
        : rejected
          ? 'Not granted'
          : 'Unlocks after approval',
      state: hasAccess ? ('done' as const) : rejected ? ('failed' as const) : ('upcoming' as const),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to my orders
        </Link>
        <button
          type="button"
          onClick={reload}
          disabled={loading}
          className={buttonClasses('outline', 'sm')}
        >
          <RefreshCw className={cn('size-3.5', loading && 'animate-spin')} aria-hidden="true" />
          {loading ? 'Checking…' : 'Refresh status'}
        </button>
      </div>

      <section className={cn('mt-5 rounded-3xl border p-6 sm:p-8', banner.wrapper)}>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex gap-4">
            <span
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-2xl ring-1 ring-inset',
                banner.iconClass,
              )}
            >
              <BannerIcon className="size-6" aria-hidden="true" />
            </span>
            <div>
              <p className={cn('text-[10px] font-semibold uppercase tracking-[0.16em]', banner.eyebrowClass)}>
                {banner.eyebrow}
              </p>
              <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                {banner.title}
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">{banner.description}</p>
            </div>
          </div>
          <StatusBadge status={order.status} className="shrink-0 self-start" />
        </div>

        {pending && payment ? (
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to={`/dashboard/read/${order.productId}`}
              className={buttonClasses('outline', 'md', 'pointer-events-none opacity-50')}
              aria-disabled="true"
              tabIndex={-1}
            >
              <BookOpen className="size-4" aria-hidden="true" />
              Reader locked
            </Link>
            <Link to="/products" className={buttonClasses('ghost', 'md')}>
              Keep browsing
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {paid && hasAccess ? (
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to={`/dashboard/read/${order.productId}`} className={buttonClasses('primary', 'md')}>
              <BookOpen className="size-4" aria-hidden="true" />
              Read your guide
            </Link>
            <Link to="/dashboard/products" className={buttonClasses('outline', 'md')}>
              My library
            </Link>
          </div>
        ) : null}

        {!payment ? (
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to={`/payment/${order.id}`} className={buttonClasses('primary', 'md')}>
              Complete UPI payment
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {rejected ? (
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to={`/checkout/${order.productId}`} className={buttonClasses('primary', 'md')}>
              Start a new order
            </Link>
            <Link to="/products" className={buttonClasses('outline', 'md')}>
              Back to guides
            </Link>
          </div>
        ) : null}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex items-center gap-2">
              <FileCheck2 className="size-4 text-brand-700" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-950">Progress</h2>
            </div>

            <ol className="mt-5 space-y-0">
              {timeline.map((step, index) => (
                <li key={step.label} className="relative flex gap-3 pb-6 last:pb-0">
                  {index < timeline.length - 1 ? (
                    <span className="absolute left-[11px] top-6 h-full w-px bg-slate-200" aria-hidden="true" />
                  ) : null}
                  <span
                    className={cn(
                      'relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ring-4 ring-white',
                      step.state === 'done' && 'bg-emerald-100 text-emerald-600',
                      step.state === 'current' && 'bg-amber-100 text-amber-600',
                      step.state === 'failed' && 'bg-rose-100 text-rose-600',
                      step.state === 'upcoming' && 'bg-slate-100 text-slate-400',
                    )}
                  >
                    {step.state === 'done' ? (
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    ) : step.state === 'failed' ? (
                      <XCircle className="size-3.5" aria-hidden="true" />
                    ) : step.state === 'current' ? (
                      <Clock3 className="size-3.5" aria-hidden="true" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={cn(
                        'text-sm font-semibold',
                        step.state === 'upcoming' ? 'text-slate-400' : 'text-slate-900',
                      )}
                    >
                      {step.label}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>

            {payment?.adminRemarks ? (
              <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Note from the store
                </p>
                <p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-700">
                  {payment.adminRemarks}
                </p>
              </div>
            ) : null}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex gap-4">
              <ProductCover
                name={order.productName}
                src={order.coverImageUrl}
                className="aspect-[4/5] w-20 shrink-0 rounded-xl"
              />
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Guide
                </p>
                <Link
                  to={`/products/${order.productId}`}
                  className="mt-1 block font-display text-base font-semibold leading-snug text-slate-950 underline-offset-4 hover:underline"
                >
                  {order.productName}
                </Link>
                <p className="mt-1.5 font-mono text-[11px] text-slate-500">{order.orderNumber}</p>
                <p className="mt-2 text-xs text-slate-500">Amount {formatCurrency(order.amount)}</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-slate-500" aria-hidden="true" />
                <p className="text-[11px] leading-5 text-slate-500">
                  Keep order number <span className="font-mono font-semibold text-slate-700">{order.orderNumber}</span> and
                  your transaction reference for support. Never share your UPI PIN or OTP.
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-2">
            <ReceiptText className="size-4 text-brand-700" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-950">Payment details</h2>
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start justify-between gap-4">
              <dt className="text-slate-500">Order</dt>
              <dd className="text-right font-mono text-xs font-medium text-slate-700">
                {order.orderNumber}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-slate-500">Order status</dt>
              <dd>
                <StatusBadge status={order.status} />
              </dd>
            </div>
            {payment ? (
              <>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-slate-500">Payment status</dt>
                  <dd>
                    <StatusBadge status={payment.status} />
                  </dd>
                </div>
                <div className="flex flex-wrap items-start justify-between gap-2 border-t border-slate-100 pt-3">
                  <dt className="text-slate-500">Transaction ID</dt>
                  <dd className="flex flex-wrap items-center justify-end gap-1.5">
                    <code className="break-all font-mono text-[11px] font-medium text-slate-700">
                      {payment.upiTransactionId}
                    </code>
                    <CopyButton value={payment.upiTransactionId} label="Copy" className="min-h-7 px-2 py-1 text-[10px]" />
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-slate-500">Submitted</dt>
                  <dd className="text-right text-xs text-slate-600">
                    {formatDateTime(payment.submittedAt)}
                  </dd>
                </div>
                {payment.verifiedAt ? (
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-slate-500">Reviewed</dt>
                    <dd className="text-right text-xs text-slate-600">
                      {formatDateTime(payment.verifiedAt)}
                    </dd>
                  </div>
                ) : null}
              </>
            ) : null}
            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3">
              <dt className="font-semibold text-slate-900">Amount</dt>
              <dd className="font-display text-lg font-semibold text-slate-950">
                {formatCurrency(order.amount)}
              </dd>
            </div>
          </dl>

          {pending && payment ? (
            <Alert tone="info" className="mt-4">
              This page checks automatically every 20 seconds. You can also refresh manually — there
              is no need to pay again.
            </Alert>
          ) : null}

          {rejected ? (
            <Alert tone="danger" title="What now?" className="mt-4">
              If money left your account and the payment was rejected, contact the store owner with
              your order number and UPI reference. Do not submit the same transaction ID again.
            </Alert>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
