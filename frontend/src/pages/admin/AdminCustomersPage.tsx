import { useState } from 'react';
import { Search, Users } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { buttonClasses } from '../../components/ui/Button';
import { Alert, EmptyState } from '../../components/ui/Feedback';
import { inputClass } from '../../components/ui/Form';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/admin';
import { formatCurrency, formatDate, initials } from '../../utils/format';

export function AdminCustomersPage() {
  useDocumentTitle('Customers');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const { data: customers, loading, error, reload } = useAsyncData(
    () => adminService.getCustomers(debouncedSearch.trim() || undefined),
    [debouncedSearch],
  );

  const list = customers ?? [];
  const totalSpent = list.reduce((sum, customer) => sum + customer.totalSpent, 0);
  const withOrders = list.filter((customer) => customer.totalOrders > 0).length;

  return (
    <div>
      <PageHeader
        eyebrow="Audience"
        title="Customers"
        description="Customer accounts, purchase counts, and lifetime approved spend."
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Customers</p>
          <p className="mt-2 font-display text-xl font-semibold text-slate-950">{list.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">With purchases</p>
          <p className="mt-2 font-display text-xl font-semibold text-slate-950">{withOrders}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Lifetime spend</p>
          <p className="mt-2 font-display text-xl font-semibold text-slate-950">{formatCurrency(totalSpent)}</p>
        </div>
      </div>

      <div className="mt-5 max-w-md">
        <label htmlFor="customer-search" className="sr-only">
          Search customers
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id="customer-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email…"
            className={`${inputClass} pl-9`}
          />
        </div>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load customers" className="mt-6">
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
        ) : list.length === 0 ? (
          <EmptyState
            icon={Users}
            title={debouncedSearch ? 'No matching customers' : 'No customers yet'}
            description={
              debouncedSearch
                ? 'Try a different name or email.'
                : 'Customers appear here after creating an account in the store.'
            }
            action={
              debouncedSearch ? (
                <button type="button" onClick={() => setSearch('')} className={buttonClasses('outline', 'md')}>
                  Clear search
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
                    <th scope="col" className="px-4 py-3 font-semibold">Customer</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Joined</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Orders</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Total spent</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {list.map((customer) => (
                    <tr key={customer.id} className="transition hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-800">
                            {initials(customer.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="max-w-56 truncate font-medium text-slate-900">{customer.name}</p>
                            <p className="max-w-56 truncate text-[11px] text-slate-400">{customer.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                        {formatDate(customer.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-slate-800">{customer.totalOrders}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(customer.totalSpent)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={customer.isActive ? 'Active' : 'Inactive'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 lg:hidden">
              {list.map((customer) => (
                <article key={customer.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-800">
                      {initials(customer.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-display text-sm font-semibold text-slate-950">{customer.name}</p>
                        <StatusBadge status={customer.isActive ? 'Active' : 'Inactive'} className="shrink-0" />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{customer.email}</p>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        <span>{customer.totalOrders} orders</span>
                        <span className="text-slate-300">·</span>
                        <span>{formatCurrency(customer.totalSpent)} spent</span>
                        <span className="text-slate-300">·</span>
                        <span>Joined {formatDate(customer.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <p className="mt-4 text-[11px] text-slate-400">
              {list.length} {list.length === 1 ? 'customer' : 'customers'} · Totals reflect approved payments only.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
