import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Copy,
  FileText,
  Info,
  QrCode,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { ProductCover } from '../components/ProductCover';
import { Button, buttonClasses } from '../components/ui/Button';
import { Alert, PageLoader } from '../components/ui/Feedback';
import { Field, FormError, inputClass } from '../components/ui/Form';
import { CopyButton } from '../components/ui/CopyButton';
import { useAssetUrl } from '../hooks/useAssetUrl';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../components/ui/Toast';
import { getApiErrorMessage } from '../services/api';
import { orderService } from '../services/orders';
import { paymentService } from '../services/payments';
import { paymentSettingsService } from '../services/payment-settings';
import type { Order, PaymentSettings } from '../types';
import { formatCurrency } from '../utils/format';

const transactionPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{5,63}$/;

export function PaymentPage() {
  useDocumentTitle('Complete payment');
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [settings, setSettings] = useState<PaymentSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) {
      setLoadError('This payment link is missing an order.');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setLoadError(null);

    Promise.all([orderService.get(orderId), paymentSettingsService.get()])
      .then(([loadedOrder, loadedSettings]) => {
        if (!active) return;
        setOrder(loadedOrder);
        setSettings(loadedSettings);
      })
      .catch((caught) => {
        if (active) setLoadError(getApiErrorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderId]);

  const qrPath = settings?.isQrConfigured ? '/api/payment-settings/qr' : null;
  const { url: qrUrl, loading: qrLoading } = useAssetUrl(qrPath, true);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <PageLoader label="Loading payment details…" />
      </div>
    );
  }

  if (loadError || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <AlertCircle className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-slate-950">
            We could not load this payment
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {loadError ?? 'The order may not exist or may belong to another account.'}
          </p>
          <Link to="/dashboard/orders" className={buttonClasses('primary', 'md', 'mt-6')}>
            Go to my orders
          </Link>
        </div>
      </div>
    );
  }

  if (order.payment) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <Clock3 className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-slate-950">
            A payment is already attached to this order
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Check the verification status of your submitted UPI reference. Please do not pay again
            for this order.
          </p>
          <Link
            to={`/payment-status/${order.id}`}
            className={buttonClasses('primary', 'md', 'mt-6')}
          >
            View payment status
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  if (order.status !== 'Pending') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Alert tone="warning" title="This order is no longer awaiting payment">
          <p>
            Its current status is {order.status}. Open your orders to review it or contact support
            with order number {order.orderNumber}.
          </p>
        </Alert>
        <Link to="/dashboard/orders" className={buttonClasses('outline', 'md', 'mt-4')}>
          View my orders
        </Link>
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);

    if (!confirmed) {
      const message = 'Please tick the confirmation checkbox to confirm that you have completed the payment.';
      setConfirmError(message);
      showToast(message, 'error');
      return;
    }

    setConfirmError(null);
    const cleaned = transactionId.trim();

    if (!transactionPattern.test(cleaned)) {
      setSubmitError('Enter a valid UPI transaction or reference ID (at least 6 letters or digits).');
      return;
    }

    setSubmitting(true);

    try {
      await paymentService.submit(order.id, cleaned, true);
      showToast('Payment submitted. Awaiting manual verification.', 'success');
      navigate(`/payment-status/${order.id}`, { replace: true });
    } catch (caught) {
      setSubmitError(getApiErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  const handleShowQr = () => {
    const message = 'Please tick the confirmation checkbox first to see the payment QR code.';
    setConfirmError(message);
    showToast(message, 'error');
  };

  const hasQr = Boolean(qrUrl);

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
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
          Step 2 of 3 · UPI payment
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-950">
          Pay {formatCurrency(order.amount)} via UPI
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Scan the store's QR, pay the exact amount, then submit the transaction reference from your
          UPI app. The store owner approves access manually.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.85fr] lg:items-start">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <QrCode className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-slate-950">Scan & pay</h2>
                  <p className="text-[11px] text-slate-500">Use any UPI app on your phone.</p>
                </div>
              </div>
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                Manual verification
              </span>
            </div>

            <div className="mt-5 rounded-xl border border-brand-200 bg-brand-50/50 px-4 py-3.5">
              <label htmlFor="confirm-payment" className="flex cursor-pointer items-start gap-3">
                <input
                  id="confirm-payment"
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => {
                    setConfirmed(event.target.checked);
                    if (event.target.checked) setConfirmError(null);
                  }}
                  className="mt-0.5 size-4 shrink-0 accent-brand-600"
                />
                <span className="text-xs leading-5 text-brand-950">
                  <span className="font-semibold">Mandatory confirmation: </span>
                  I have paid {formatCurrency(order.amount)}
                  {settings?.upiId ? (
                    <>
                      {' '}
                      to <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-brand-900">{settings.upiId}</code>{' '}
                    </>
                  ) : (
                    " to the store's UPI ID "
                  )}
                  and the transaction reference I submit below is genuine.
                </span>
              </label>
              {confirmError ? (
                <p role="alert" className="mt-2 flex items-start gap-1.5 text-[11px] font-medium leading-5 text-rose-600">
                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  {confirmError}
                </p>
              ) : null}
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-[220px_1fr] sm:items-start">
              <div className="mx-auto w-full max-w-[220px]">
                {!confirmed ? (
                  <div className="flex aspect-square flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
                    <QrCode className="size-8 text-slate-400" aria-hidden="true" />
                    <p className="mt-2 text-xs font-semibold text-slate-700">QR code locked</p>
                    <p className="mt-1 text-[10px] leading-4 text-slate-500">
                      Tick the confirmation above to reveal the payment QR.
                    </p>
                    <button
                      type="button"
                      onClick={handleShowQr}
                      className="mt-3 text-[10px] font-semibold text-brand-700 underline underline-offset-2"
                    >
                      Show QR code
                    </button>
                  </div>
                ) : qrLoading ? (
                  <div className="flex aspect-square items-center justify-center rounded-2xl border border-slate-200 bg-slate-50">
                    <div className="size-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
                  </div>
                ) : hasQr ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-xs">
                    <img
                      src={qrUrl ?? undefined}
                      alt={`UPI QR code for ${settings?.upiId ?? 'the store'}`}
                      className="aspect-square w-full rounded-xl object-contain"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-square flex-col items-center justify-center rounded-2xl border border-dashed border-amber-300 bg-amber-50 p-4 text-center">
                    <QrCode className="size-8 text-amber-500" aria-hidden="true" />
                    <p className="mt-2 text-xs font-semibold text-amber-900">QR not set up yet</p>
                    <p className="mt-1 text-[10px] leading-4 text-amber-700">
                      Use the UPI ID shown on the right, or contact the store owner.
                    </p>
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Amount to pay
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <p className="font-display text-3xl font-semibold text-slate-950">
                    {formatCurrency(order.amount)}
                  </p>
                  <CopyButton value={String(order.amount)} label="Copy amount" />
                </div>

                <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Store UPI ID
                </p>
                {settings?.upiId ? (
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <code className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-800">
                      {settings.upiId}
                    </code>
                    <CopyButton value={settings.upiId} label="Copy UPI ID" />
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-rose-600">
                    The store owner has not added a UPI ID yet.
                  </p>
                )}

                {settings?.paymentInstructions ? (
                  <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                      Instructions
                    </p>
                    <p className="mt-1 whitespace-pre-line text-xs leading-5 text-slate-600">
                      {settings.paymentInstructions}
                    </p>
                  </div>
                ) : null}

                <div className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-amber-800">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  Pay the exact amount. A different amount may delay or block verification.
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                <FileText className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-950">Submit your transaction reference</h2>
                <p className="text-[11px] text-slate-500">
                  Find it in your UPI app under payment history or details.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              <FormError message={submitError} />

              <Field
                label="UPI transaction / reference ID"
                htmlFor="upi-transaction-id"
                hint="6-64 letters, digits, hyphens, or underscores. Use the ID from your payment, not your phone number."
                required
              >
                <input
                  id="upi-transaction-id"
                  type="text"
                  required
                  autoComplete="off"
                  autoCapitalize="characters"
                  value={transactionId}
                  onChange={(event) => setTransactionId(event.target.value)}
                  placeholder="e.g. 423867190234"
                  className={`${inputClass} font-mono uppercase tracking-wide`}
                />
              </Field>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="submit" size="lg" loading={submitting} className="flex-1">
                  Submit for verification
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
                <Link
                  to={`/payment-status/${order.id}`}
                  className={buttonClasses('outline', 'lg')}
                >
                  Check status
                </Link>
              </div>
            </form>

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-3">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <p className="text-[11px] leading-5 text-emerald-800">
                Submitting a reference does not grant access. Only admin approval unlocks the PDF.
              </p>
            </div>
          </section>
        </div>

        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft lg:sticky lg:top-24">
          <div className="flex gap-4">
            <ProductCover
              name={order.productName}
              src={order.coverImageUrl}
              className="aspect-[4/5] w-20 shrink-0 rounded-xl"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Order
              </p>
              <p className="mt-1 font-display text-sm font-semibold leading-snug text-slate-950">
                {order.productName}
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-500">{order.orderNumber}</p>
            </div>
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Guide</dt>
              <dd className="font-medium text-slate-800">{formatCurrency(order.amount)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Fees</dt>
              <dd className="font-medium text-slate-800">{formatCurrency(0)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-slate-100 pt-3">
              <dt className="font-semibold text-slate-900">Total</dt>
              <dd className="font-display text-lg font-semibold text-slate-950">
                {formatCurrency(order.amount)}
              </dd>
            </div>
          </dl>

          <div className="mt-5 space-y-2.5 rounded-xl bg-slate-50 px-3.5 py-3.5 text-[11px] leading-5 text-slate-500">
            <p className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              Pay once for this order — do not submit multiple payments.
            </p>
            <p className="flex items-start gap-2">
              <Smartphone className="mt-0.5 size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              Keep your UPI app's success screen until the payment is approved.
            </p>
            <p className="flex items-start gap-2">
              <Copy className="mt-0.5 size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              Keep order number {order.orderNumber} handy if you need support.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
