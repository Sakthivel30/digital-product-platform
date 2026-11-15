import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CreditCard, ReceiptText } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { buttonClasses } from '../../components/ui/Button';
import { Alert, EmptyState } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { paymentService } from '../../services/payments';
import type { PaymentStatus } from '../../types';
import { cn } from '../../utils/cn';
import { formatCurrency, formatDateTime } from '../../utils/format';

const filters: Array<{ label: string; value: PaymentStatus | 'All' }> = [
  { label: 'All', value: 'All' },
  { label: 'Pending', value: 'Pending' },
  { label: 'Paid', value: 'Paid' },
  { label: 'Rejected', value: 'Rejected' },
];

export function PaymentsPage() {
  useDocumentTitle('Payment history');
  const { data: payments, loading, error, reload } = useAsyncData(() => paymentService.getMine(), []);
  const [filter, setFilter] = useState<PaymentStatus | 'All'>('All');

  const filtered = useMemo(
    () => (payments ?? []).filter((payment) => filter === 'All' || payment.status === filter),
    [payments, filter],
  );

  const paidTotal = (payments ?? [])
    .filter((payment) => payment.status === 'Paid')
    .reduce((sum, payment) => sum + payment.amount, 0);
  const pendingCount = (payments ?? []).filter((payment) => payment.status === 'Pending').length;

  return (
    <div>
      <PageHeader
        eyebrow="Payments"
        title="Payment history"
        description="Track every UPI reference you have submitted and its verification result."
        actions={
          <Link to="/dashboard/orders" className={buttonClasses('outline', 'md')}>
            View orders
          </Link>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Approved total</p>
          <p className="mt-2 font-display text-xl font-semibold text-slate-950">{formatCurrency(paidTotal)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Payments submitted</p>
          <p className="mt-2 font-display text-xl font-semibold text-slate-950">{(payments ?? []).length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Awaiting review</p>
          <p className="mt-2 font-display text-xl font-semibold text-slate-950">{pendingCount}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {filters.map((item) => {
          const count =
            item.value === 'All'
              ? (payments ?? []).length
              : (payments ?? []).filter((payment) => payment.status === item.value).length;

          return (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                filter === item.value
                  ? 'border-brand-200 bg-brand-50 text-brand-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
              )}
            >
              {item.label}
              <span className="ml-1.5 text-[10px] opacity-60">{count}</span>
            </button>
          );
        })}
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
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-24 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title={filter === 'All' ? 'No payments submitted yet' : `No ${filter.toLowerCase()} payments`}
            description={
              filter === 'All'
                ? 'After you pay through UPI and submit a transaction reference, it will appear here.'
                : 'Try a different filter to review your other payments.'
            }
            action={
              filter === 'All' ? (
                <Link to="/products" className={buttonClasses('primary', 'md')}>
                  Browse guides
                </Link>
              ) : (
                <button type="button" onClick={() => setFilter('All')} className={buttonClasses('outline', 'md')}>
                  Show all payments
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-400">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Submitted</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Guide</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Transaction ID</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Amount</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((payment) => (
                    <tr key={payment.id} className="transition hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(payment.submittedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-56 truncate font-medium text-slate-900">{payment.productName}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-slate-400">{payment.orderNumber}</p>
                      </td>
                      <td className="px-4 py-3">
                        <code className="font-mono text-[11px] text-slate-600">{payment.upiTransactionId}</code>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{formatCurrency(payment.amount)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={payment.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={`/payment-status/${payment.orderId}`}
                          className={buttonClasses('ghost', 'sm')}
                        >
                          View
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 lg:hidden">
              {filtered.map((payment) => (
                <article key={payment.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-slate-950">
                        {payment.productName}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-400">{payment.orderNumber}</p>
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
                      <dt className="text-slate-400">Transaction ID</dt>
                      <dd className="break-all font-mono text-[11px] text-slate-600">
                        {payment.upiTransactionId}
                      </dd>
                    </div>
                  </dl>
                  {payment.adminRemarks ? (
                    <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-[11px] leading-5 text-rose-700">
                      {payment.adminRemarks}
                    </p>
                  ) : null}
                  <Link
                    to={`/payment-status/${payment.orderId}`}
                    className={buttonClasses('outline', 'sm', 'mt-3 w-full')}
                  >
                    View payment status
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>

            {filter === 'All' && pendingCount > 0 ? (
              <Alert tone="info" className="mt-4">
                Pending payments are verified manually. You will not be charged again — wait for the
                store owner to approve or reject the submitted reference.
              </Alert>
            ) : null}

            <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400">
              <ReceiptText className="size-3.5" aria-hidden="true" />
              Payment records are kept for your account and cannot be deleted from this page.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
