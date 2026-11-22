import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Search,
  ShieldCheck,
  WalletCards,
  XCircle,
} from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert, EmptyState } from '../../components/ui/Feedback';
import { inputClass } from '../../components/ui/Form';
import { Pagination } from '../../components/ui/Pagination';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/Toast';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/admin';
import { getApiErrorMessage } from '../../services/api';
import type { Payment, PaymentStatus } from '../../types';
import { cn } from '../../utils/cn';
import { formatCurrency, formatDateTime } from '../../utils/format';

const PAGE_SIZE = 15;

const filters: Array<{ label: string; value: PaymentStatus | 'All' }> = [
  { label: 'All', value: 'All' },
  { label: 'Pending', value: 'Pending' },
  { label: 'Paid', value: 'Paid' },
  { label: 'Rejected', value: 'Rejected' },
];

function parseStatus(value: string | null): PaymentStatus | 'All' {
  return value === 'Pending' || value === 'Paid' || value === 'Rejected' ? value : 'All';
}

interface ReviewState {
  payment: Payment;
  action: 'approve' | 'reject';
}

export function AdminPaymentsPage() {
  useDocumentTitle('Admin payments');
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [status, setStatus] = useState<PaymentStatus | 'All'>(() => parseStatus(searchParams.get('status')));
  const [search, setSearch] = useState(() => searchParams.get('search') ?? '');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search);

  const [review, setReview] = useState<ReviewState | null>(null);
  const [remarks, setRemarks] = useState('');
  const [remarksError, setRemarksError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  const { data, loading, error, reload } = useAsyncData(
    () =>
      adminService.getPayments({
        status: status === 'All' ? undefined : status,
        search: debouncedSearch.trim() || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    [status, debouncedSearch, page],
  );

  useEffect(() => {
    const next = new URLSearchParams();
    if (status !== 'All') next.set('status', status);
    if (debouncedSearch.trim()) next.set('search', debouncedSearch.trim());
    setSearchParams(next, { replace: true });
  }, [status, debouncedSearch, setSearchParams]);

  const payments = data?.items ?? [];

  const openReview = (payment: Payment, action: 'approve' | 'reject') => {
    setReview({ payment, action });
    setRemarks('');
    setRemarksError(null);
  };

  const closeReview = () => {
    if (acting) return;
    setReview(null);
    setRemarksError(null);
  };

  const handleConfirm = async () => {
    if (!review) return;

    if (review.action === 'reject' && remarks.trim().length < 3) {
      setRemarksError('Add a short reason so the customer understands why the payment was rejected.');
      return;
    }

    setActing(true);
    setRemarksError(null);

    try {
      if (review.action === 'approve') {
        await adminService.approvePayment(review.payment.id, remarks);
        showToast('Payment approved. Customer access is now active.', 'success');
      } else {
        await adminService.rejectPayment(review.payment.id, remarks);
        showToast('Payment rejected. Customer access remains locked.', 'success');
      }

      setReview(null);
      setRemarks('');

      if (payments.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        reload();
      }
    } catch (caught) {
      setRemarksError(getApiErrorMessage(caught));
    } finally {
      setActing(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Verification queue"
        title="Payments"
        description="Match every UPI reference against your own payment app before approving access."
      />

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => {
                setStatus(item.value);
                setPage(1);
              }}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                status === item.value
                  ? 'border-brand-200 bg-brand-50 text-brand-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <label htmlFor="admin-payment-search" className="sr-only">
            Search payments
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id="admin-payment-search"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="UTR, order, customer…"
            className={`${inputClass} pl-9`}
          />
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
        <p className="text-[11px] leading-5 text-amber-900">
          Approval activates the customer's access immediately. Reject only after checking your UPI
          account — add a reason so the customer knows what to do next.
        </p>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load payments" className="mt-6">
          <p>{error}</p>
          <button type="button" onClick={reload} className="mt-2 text-xs font-semibold underline underline-offset-2">
            Try again
          </button>
        </Alert>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : payments.length === 0 ? (
          <EmptyState
            icon={WalletCards}
            title={
              status === 'Pending' && !debouncedSearch ? 'The queue is clear' : 'No matching payments'
            }
            description={
              status === 'Pending' && !debouncedSearch
                ? 'There are no UPI submissions waiting for verification right now.'
                : 'Try a different status filter or search term.'
            }
            action={
              status !== 'All' || debouncedSearch ? (
                <button
                  type="button"
                  onClick={() => {
                    setStatus('All');
                    setSearch('');
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  Clear filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-400">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Submitted</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Customer</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Product</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Amount</th>
                    <th scope="col" className="px-4 py-3 font-semibold">UTR</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((payment) => (
                    <tr key={payment.id} className="transition hover:bg-slate-50/60">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(payment.submittedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-40 truncate font-medium text-slate-900">{payment.customerName}</p>
                        <p className="max-w-40 truncate text-[11px] text-slate-400">{payment.customerEmail}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-40 truncate text-xs text-slate-700">{payment.productName}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-slate-400">{payment.orderNumber}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(payment.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <code className="font-mono text-[10px] text-slate-600">{payment.upiTransactionId}</code>
                        <p
                          className={cn(
                            'mt-1 max-w-40 truncate text-[10px]',
                            payment.customerConfirmedPayment ? 'text-emerald-600' : 'text-amber-600',
                          )}
                          title={
                            payment.customerConfirmedAt
                              ? `Customer confirmed payment on ${formatDateTime(payment.customerConfirmedAt)}`
                              : 'Customer did not confirm payment'
                          }
                        >
                          {payment.customerConfirmedPayment ? 'Customer confirmed paid' : 'Not confirmed'}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={payment.status} />
                        {payment.adminRemarks ? (
                          <p
                            className="mt-1 max-w-40 truncate text-[10px] text-slate-400"
                            title={payment.adminRemarks}
                          >
                            {payment.adminRemarks}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        {payment.status === 'Pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => openReview(payment, 'approve')}
                              icon={<CheckCircle2 className="size-3.5" aria-hidden="true" />}
                            >
                              Approve
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                              onClick={() => openReview(payment, 'reject')}
                              icon={<XCircle className="size-3.5" aria-hidden="true" />}
                            >
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <p className="text-right text-[11px] text-slate-400">
                            {payment.verifiedAt ? formatDateTime(payment.verifiedAt) : '—'}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 lg:hidden">
              {payments.map((payment) => (
                <article key={payment.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-slate-950">
                        {payment.productName}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {payment.customerName} · {payment.customerEmail}
                      </p>
                    </div>
                    <StatusBadge status={payment.status} className="shrink-0" />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-slate-400">Amount</dt>
                      <dd className="font-semibold text-slate-800">{formatCurrency(payment.amount)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Submitted</dt>
                      <dd className="text-slate-700">{formatDateTime(payment.submittedAt)}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-slate-400">UTR</dt>
                      <dd className="break-all font-mono text-[10px] text-slate-600">
                        {payment.upiTransactionId}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-slate-400">Customer confirmation</dt>
                      <dd
                        className={
                          payment.customerConfirmedPayment
                            ? 'font-medium text-emerald-700'
                            : 'font-medium text-amber-700'
                        }
                      >
                        {payment.customerConfirmedPayment
                          ? `Confirmed paid · ${formatDateTime(payment.customerConfirmedAt)}`
                          : 'Not confirmed by customer'}
                      </dd>
                    </div>
                  </dl>

                  {payment.adminRemarks ? (
                    <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-5 text-slate-500">
                      {payment.adminRemarks}
                    </p>
                  ) : null}

                  {payment.status === 'Pending' ? (
                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => openReview(payment, 'approve')}
                        icon={<CheckCircle2 className="size-3.5" aria-hidden="true" />}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-rose-600"
                        onClick={() => openReview(payment, 'reject')}
                        icon={<XCircle className="size-3.5" aria-hidden="true" />}
                      >
                        Reject
                      </Button>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-400">
                {data?.totalCount ?? 0} {data?.totalCount === 1 ? 'payment' : 'payments'} found
              </p>
              <Pagination page={data?.page ?? 1} totalPages={data?.totalPages ?? 1} onPageChange={setPage} />
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(review)}
        title={review?.action === 'approve' ? 'Approve this payment?' : 'Reject this payment?'}
        description={
          review
            ? `${review.payment.customerName} · ${review.payment.productName} · ${formatCurrency(review.payment.amount)}`
            : undefined
        }
        confirmLabel={review?.action === 'approve' ? 'Approve & grant access' : 'Reject payment'}
        tone={review?.action === 'approve' ? 'primary' : 'danger'}
        loading={acting}
        onConfirm={handleConfirm}
        onCancel={closeReview}
      >
        {review ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] leading-5 text-slate-600">
              <p className="font-mono break-all">UTR: {review.payment.upiTransactionId}</p>
              <p className="mt-1">Order: {review.payment.orderNumber}</p>
              <p className="mt-1">Submitted: {formatDateTime(review.payment.submittedAt)}</p>
              <p
                className={
                  review.payment.customerConfirmedPayment
                    ? 'mt-1 font-medium text-emerald-700'
                    : 'mt-1 font-medium text-amber-700'
                }
              >
                Customer confirmation:{' '}
                {review.payment.customerConfirmedPayment
                  ? `checked paid · ${formatDateTime(review.payment.customerConfirmedAt)}`
                  : 'not given'}
              </p>
            </div>

            <div>
              <label htmlFor="admin-remarks" className="block text-xs font-medium text-slate-700">
                {review.action === 'approve' ? 'Note (optional)' : 'Reason for rejection'}
              </label>
              <textarea
                id="admin-remarks"
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                rows={3}
                maxLength={1000}
                placeholder={
                  review.action === 'approve'
                    ? 'Optional note saved with this payment.'
                    : 'e.g. No matching UPI payment found for this reference.'
                }
                className={`${inputClass} mt-1.5 min-h-20 resize-y`}
              />
              {remarksError ? (
                <p className="mt-1.5 text-xs font-medium text-rose-600">{remarksError}</p>
              ) : null}
            </div>

            {review.action === 'approve' ? (
              <p className="flex items-start gap-2 text-[11px] leading-5 text-emerald-700">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                The order will be marked paid and the customer's guide access activated.
              </p>
            ) : (
              <p className="flex items-start gap-2 text-[11px] leading-5 text-rose-700">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                The order will be marked rejected and the customer will not get PDF access.
              </p>
            )}
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
