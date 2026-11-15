import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingBag } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { buttonClasses } from '../../components/ui/Button';
import { Alert, EmptyState } from '../../components/ui/Feedback';
import { inputClass } from '../../components/ui/Form';
import { Pagination } from '../../components/ui/Pagination';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/admin';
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

const PAGE_SIZE = 15;

export function AdminOrdersPage() {
  useDocumentTitle('Admin orders');
  const [status, setStatus] = useState<OrderStatus | 'All'>('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebouncedValue(search);

  const { data, loading, error, reload } = useAsyncData(
    () =>
      adminService.getOrders({
        status: status === 'All' ? undefined : status,
        search: debouncedSearch.trim() || undefined,
        page,
        pageSize: PAGE_SIZE,
      }),
    [status, debouncedSearch, page],
  );

  const orders = data?.items ?? [];

  const handleFilter = (next: OrderStatus | 'All') => {
    setStatus(next);
    setPage(1);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Sales"
        title="Orders"
        description="Every customer order, its payment reference, and current fulfillment state."
        actions={
          <Link to="/admin/payments?status=Pending" className={buttonClasses('outline', 'md')}>
            Review payments
          </Link>
        }
      />

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => handleFilter(item.value)}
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
          <label htmlFor="admin-order-search" className="sr-only">
            Search orders
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id="admin-order-search"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Order, customer, product…"
            className={`${inputClass} pl-9`}
          />
        </div>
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
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title={status === 'All' && !debouncedSearch ? 'No orders yet' : 'No matching orders'}
            description={
              status === 'All' && !debouncedSearch
                ? 'Orders will appear here as soon as customers check out.'
                : 'Try clearing the status filter or changing your search term.'
            }
            action={
              status !== 'All' || debouncedSearch ? (
                <button
                  type="button"
                  onClick={() => {
                    handleFilter('All');
                    setSearch('');
                  }}
                  className={buttonClasses('outline', 'md')}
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
                    <th scope="col" className="px-4 py-3 font-semibold">Order</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Customer</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Product</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Amount</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Payment ref</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Placed</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((order) => (
                    <tr key={order.id} className="transition hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <p className="font-mono text-[11px] font-semibold text-slate-700">{order.orderNumber}</p>
                        <p className="mt-0.5 text-[10px] text-slate-400">{formatDateTime(order.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-44 truncate font-medium text-slate-900">{order.customerName}</p>
                        <p className="max-w-44 truncate text-[11px] text-slate-400">{order.customerEmail}</p>
                      </td>
                      <td className="max-w-44 px-4 py-3">
                        <p className="truncate text-xs text-slate-700">{order.productName}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(order.amount)}
                      </td>
                      <td className="px-4 py-3">
                        {order.payment ? (
                          <div>
                            <code className="font-mono text-[10px] text-slate-600">
                              {order.payment.upiTransactionId}
                            </code>
                            <div className="mt-1">
                              <StatusBadge status={order.payment.status} />
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">Not submitted</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.accessStatus ?? 'None'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 lg:hidden">
              {orders.map((order) => (
                <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-semibold text-slate-950">
                        {order.productName}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-400">{order.orderNumber}</p>
                    </div>
                    <StatusBadge status={order.status} className="shrink-0" />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <dt className="text-slate-400">Customer</dt>
                      <dd className="truncate text-slate-700">{order.customerName}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Amount</dt>
                      <dd className="font-semibold text-slate-800">{formatCurrency(order.amount)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Placed</dt>
                      <dd className="text-slate-700">{formatDateTime(order.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Access</dt>
                      <dd>
                        <StatusBadge status={order.accessStatus ?? 'None'} />
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-slate-400">Payment reference</dt>
                      <dd className="break-all font-mono text-[10px] text-slate-600">
                        {order.payment?.upiTransactionId ?? 'Not submitted'}
                      </dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-400">
                {data?.totalCount ?? 0} {data?.totalCount === 1 ? 'order' : 'orders'} found
              </p>
              <Pagination page={data?.page ?? 1} totalPages={data?.totalPages ?? 1} onPageChange={setPage} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
