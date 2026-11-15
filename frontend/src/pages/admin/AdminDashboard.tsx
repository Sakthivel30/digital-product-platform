import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  LayoutDashboard,
  Package,
  Plus,
  QrCode,
  ReceiptText,
  ShoppingBag,
  Users,
  WalletCards,
} from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { ProductCover } from '../../components/ProductCover';
import { buttonClasses } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/admin';
import { formatCurrency, formatDateTime, pluralize } from '../../utils/format';

export function AdminDashboard() {
  useDocumentTitle('Admin overview');
  const { data, loading, error, reload } = useAsyncData(
    () =>
      Promise.all([
        adminService.getStats(),
        adminService.getPendingPayments(),
        adminService.getOrders({ page: 1, pageSize: 5 }),
      ]),
    [],
  );

  const stats = data?.[0] ?? null;
  const pendingPayments = data?.[1] ?? [];
  const recentOrders = data?.[2]?.items ?? [];

  const cards = stats
    ? [
        {
          label: 'Total sales',
          value: formatCurrency(stats.totalSales),
          detail: `${stats.approvedPayments} approved ${pluralize(stats.approvedPayments, 'payment')}`,
          icon: WalletCards,
          tone: 'bg-emerald-50 text-emerald-700',
        },
        {
          label: 'Pending payments',
          value: String(stats.pendingPayments),
          detail: 'Verify UPI references',
          icon: Clock3,
          tone: 'bg-amber-50 text-amber-700',
        },
        {
          label: 'Orders',
          value: String(stats.totalOrders),
          detail: `${stats.rejectedPayments} rejected all time`,
          icon: ShoppingBag,
          tone: 'bg-slate-100 text-slate-600',
        },
        {
          label: 'Customers',
          value: String(stats.totalCustomers),
          detail: `${stats.publishedProducts} of ${stats.totalProducts} products live`,
          icon: Users,
          tone: 'bg-brand-50 text-brand-700',
        },
      ]
    : [];

  return (
    <div>
      <PageHeader
        eyebrow="Admin studio"
        title="Overview"
        description="Keep an eye on sales, pending UPI verifications, and the health of your catalog."
        actions={
          <>
            <Link to="/admin/products/create" className={buttonClasses('primary', 'md')}>
              <Plus className="size-4" aria-hidden="true" />
              Add product
            </Link>
            <Link to="/admin/payments?status=Pending" className={buttonClasses('outline', 'md')}>
              Review payments
            </Link>
          </>
        }
      />

      {error ? (
        <Alert tone="danger" title="Could not load the dashboard" className="mt-6">
          <p>{error}</p>
          <button type="button" onClick={reload} className="mt-2 text-xs font-semibold underline underline-offset-2">
            Try again
          </button>
        </Alert>
      ) : null}

      {!loading && pendingPayments.length > 0 ? (
        <Alert
          tone="warning"
          title={`${pendingPayments.length} ${pluralize(pendingPayments.length, 'payment needs', 'payments need')} your attention`}
          className="mt-6"
        >
          <p>
            Customers are waiting for access. Verify each UPI reference before approving.{' '}
            <Link
              to="/admin/payments?status=Pending"
              className="font-semibold underline underline-offset-2"
            >
              Open the review queue
            </Link>
          </p>
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(loading ? [0, 1, 2, 3] : cards).map((card, index) => {
          if (loading || !card || typeof card === 'number') {
            return (
              <div key={index} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="size-10 animate-pulse rounded-xl bg-slate-100" />
                <div className="mt-4 h-8 w-24 animate-pulse rounded bg-slate-100" />
                <div className="mt-2 h-3 w-28 animate-pulse rounded bg-slate-100" />
              </div>
            );
          }

          const CardIcon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <span className={`flex size-10 items-center justify-center rounded-xl ${card.tone}`}>
                <CardIcon className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-2xl font-semibold text-slate-950">{card.value}</p>
              <p className="mt-1 text-xs font-semibold text-slate-600">{card.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{card.detail}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr] xl:items-start">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-950">Pending verifications</h2>
              <p className="mt-0.5 text-[11px] text-slate-500">Oldest submissions first</p>
            </div>
            <Link
              to="/admin/payments?status=Pending"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
            >
              Review all
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-16 animate-pulse rounded-xl bg-slate-50" />
              ))}
            </div>
          ) : pendingPayments.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <BadgeCheck className="mx-auto size-6 text-emerald-500" aria-hidden="true" />
              <p className="mt-2 text-sm font-semibold text-slate-800">All caught up</p>
              <p className="mt-1 text-xs text-slate-500">No payments are waiting for verification.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {pendingPayments.slice(0, 4).map((payment) => (
                <li key={payment.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{payment.productName}</p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {payment.customerName} · {payment.customerEmail}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-slate-400">
                      UTR {payment.upiTransactionId} · {formatDateTime(payment.submittedAt)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <p className="text-sm font-semibold text-slate-900">{formatCurrency(payment.amount)}</p>
                    <Link
                      to={`/admin/payments?status=Pending&search=${encodeURIComponent(payment.upiTransactionId)}`}
                      className={buttonClasses('outline', 'sm')}
                    >
                      Review
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-950">Recent orders</h2>
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800"
              >
                All orders
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-2 p-4">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="h-14 animate-pulse rounded-xl bg-slate-50" />
                ))}
              </div>
            ) : recentOrders.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <ReceiptText className="mx-auto size-5 text-slate-400" aria-hidden="true" />
                <p className="mt-2 text-xs font-medium text-slate-500">No orders yet</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <li key={order.id} className="flex items-center gap-3 px-5 py-3.5">
                    <ProductCover
                      name={order.productName}
                      src={order.coverImageUrl}
                      className="aspect-[4/5] w-9 shrink-0 rounded-md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900">{order.productName}</p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-400">
                        {order.customerName} · {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs font-semibold text-slate-800">
                        {formatCurrency(order.amount)}
                      </span>
                      <StatusBadge status={order.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-950">Quick actions</h2>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                to="/admin/products/create"
                className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <Plus className="size-4 text-brand-700" aria-hidden="true" />
                Add a product
              </Link>
              <Link
                to="/admin/products"
                className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <Package className="size-4 text-brand-700" aria-hidden="true" />
                Manage catalog
              </Link>
              <Link
                to="/admin/customers"
                className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <Users className="size-4 text-brand-700" aria-hidden="true" />
                View customers
              </Link>
              <Link
                to="/admin/payment-settings"
                className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <QrCode className="size-4 text-brand-700" aria-hidden="true" />
                Payment settings
              </Link>
            </div>
          </section>

          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
            <LayoutDashboard className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
            <p className="text-[11px] leading-5 text-slate-500">
              Only approve a payment after matching the UTR and amount in your own UPI app.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
