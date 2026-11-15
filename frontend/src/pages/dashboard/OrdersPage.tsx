import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, ReceiptText } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { ProductCover } from '../../components/ProductCover';
import { buttonClasses } from '../../components/ui/Button';
import { Alert, EmptyState } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orders';
import type { OrderStatus } from '../../types';
import { cn } from '../../utils/cn';
import { formatCurrency, formatDateTime } from '../../utils/format';

const filters: Array<{ label: string; value: OrderStatus | 'All' }> = [
  { label: 'All', value: 'All' },
  { label: 'Pending', value: 'Pending' },
  { label: 'Paid', value: 'Paid' },
  { label: 'Rejected', value: 'Rejected' },
  { label: 'Cancelled', value: 'Cancelled' },
];

export function OrdersPage() {
  useDocumentTitle('My orders');
  const { data: orders, loading, error, reload } = useAsyncData(() => orderService.getMine(), []);
  const [filter, setFilter] = useState<OrderStatus | 'All'>('All');

  const filtered = useMemo(
    () => (orders ?? []).filter((order) => filter === 'All' || order.status === filter),
    [orders, filter],
  );

  return (
    <div>
      <PageHeader
        eyebrow="Purchases"
        title="My orders"
        description="Every order, its payment status, and the next action — all in one list."
        actions={
          <Link to="/products" className={buttonClasses('primary', 'md')}>
            Browse guides
          </Link>
        }
      />

      <div className="mt-5 flex flex-wrap gap-2">
        {filters.map((item) => {
          const count =
            item.value === 'All'
              ? (orders ?? []).length
              : (orders ?? []).filter((order) => order.status === item.value).length;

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
        <Alert tone="danger" title="Could not load orders" className="mt-6">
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
              <div key={item} className="h-32 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={filter === 'All' ? 'No orders yet' : `No ${filter.toLowerCase()} orders`}
            description={
              filter === 'All'
                ? 'When you buy a guide, its order and payment status will appear here.'
                : 'Try a different filter to see your other orders.'
            }
            action={
              filter === 'All' ? (
                <Link to="/products" className={buttonClasses('primary', 'md')}>
                  Browse guides
                </Link>
              ) : (
                <button type="button" onClick={() => setFilter('All')} className={buttonClasses('outline', 'md')}>
                  Show all orders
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
                    <th scope="col" className="px-4 py-3 font-semibold">Guide</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Order</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Amount</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Payment</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((order) => (
                    <tr key={order.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <ProductCover
                            name={order.productName}
                            src={order.coverImageUrl}
                            className="aspect-[4/5] w-9 shrink-0 rounded-md"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/products/${order.productId}`}
                              className="block max-w-56 truncate font-medium text-slate-900 hover:underline"
                            >
                              {order.productName}
                            </Link>
                            <p className="text-[11px] text-slate-400">{formatDateTime(order.createdAt)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-[11px] text-slate-600">{order.orderNumber}</span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(order.amount)}
                      </td>
                      <td className="px-4 py-3">
                        {order.payment ? (
                          <span className="font-mono text-[11px] text-slate-500">
                            {order.payment.upiTransactionId}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">Not submitted</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <OrderAction order={order} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 lg:hidden">
              {filtered.map((order) => (
                <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex gap-3">
                    <ProductCover
                      name={order.productName}
                      src={order.coverImageUrl}
                      className="aspect-[4/5] w-16 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/products/${order.productId}`}
                          className="font-display text-sm font-semibold leading-snug text-slate-950"
                        >
                          {order.productName}
                        </Link>
                        <StatusBadge status={order.status} className="shrink-0" />
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-slate-400">{order.orderNumber}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatCurrency(order.amount)} · {formatDateTime(order.createdAt)}
                      </p>
                      {order.payment ? (
                        <p className="mt-1 break-all font-mono text-[10px] text-slate-400">
                          UTR: {order.payment.upiTransactionId}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="mt-3 border-t border-slate-100 pt-3">
                    <OrderAction order={order} fullWidth />
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function OrderAction({ order, fullWidth = false }: { order: import('../../types').Order; fullWidth?: boolean }) {
  if (order.accessStatus === 'Active') {
    return (
      <Link
        to={`/dashboard/read/${order.productId}`}
        className={buttonClasses('primary', 'sm', fullWidth ? 'w-full' : undefined)}
      >
        <BookOpen className="size-3.5" aria-hidden="true" />
        Read guide
      </Link>
    );
  }

  if (order.payment) {
    return (
      <Link
        to={`/payment-status/${order.id}`}
        className={buttonClasses('outline', 'sm', fullWidth ? 'w-full' : undefined)}
      >
        Payment status
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    );
  }

  if (order.status === 'Pending') {
    return (
      <Link
        to={`/payment/${order.id}`}
        className={buttonClasses('primary', 'sm', fullWidth ? 'w-full' : undefined)}
      >
        Pay now
      </Link>
    );
  }

  if (order.status === 'Rejected' || order.status === 'Cancelled') {
    return (
      <Link
        to={`/checkout/${order.productId}`}
        className={buttonClasses('outline', 'sm', fullWidth ? 'w-full' : undefined)}
      >
        Order again
      </Link>
    );
  }

  return (
    <Link
      to={`/payment-status/${order.id}`}
      className={buttonClasses('ghost', 'sm', fullWidth ? 'w-full' : undefined)}
    >
      Details
    </Link>
  );
}
