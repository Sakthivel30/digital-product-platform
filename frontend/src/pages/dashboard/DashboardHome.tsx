import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Clock3,
  CreditCard,
  ReceiptText,
  ShoppingBag,
  WalletCards,
} from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { ProductCover } from '../../components/ProductCover';
import { buttonClasses } from '../../components/ui/Button';
import { Alert, EmptyState } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuth } from '../../hooks/useAuth';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orders';
import { paymentService } from '../../services/payments';
import { formatCurrency, formatDate, pluralize } from '../../utils/format';

export function DashboardHome() {
  useDocumentTitle('My dashboard');
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsyncData(
    () => Promise.all([orderService.getMine(), paymentService.getMine()]),
    [],
  );

  const orders = data?.[0] ?? [];
  const payments = data?.[1] ?? [];
  const owned = orders.filter((order) => order.accessStatus === 'Active');
  const uniqueOwned = owned.filter(
    (order, index) => owned.findIndex((item) => item.productId === order.productId) === index,
  );
  const pendingPayments = payments.filter((payment) => payment.status === 'Pending');
  const totalSpent = payments
    .filter((payment) => payment.status === 'Paid')
    .reduce((sum, payment) => sum + payment.amount, 0);

  const stats = [
    {
      label: 'Guides owned',
      value: uniqueOwned.length,
      detail: 'Ready to read',
      icon: BookOpen,
      tone: 'bg-brand-50 text-brand-700',
    },
    {
      label: 'Pending payments',
      value: pendingPayments.length,
      detail: 'Awaiting verification',
      icon: Clock3,
      tone: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Total orders',
      value: orders.length,
      detail: 'All time',
      icon: ReceiptText,
      tone: 'bg-slate-100 text-slate-600',
    },
    {
      label: 'Total spent',
      value: formatCurrency(totalSpent),
      detail: 'Approved payments',
      icon: WalletCards,
      tone: 'bg-emerald-50 text-emerald-700',
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="My library"
        title={`Welcome back${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`}
        description="Your guides, orders, and payment statuses in one place."
        actions={
          <Link to="/products" className={buttonClasses('primary', 'md')}>
            Browse guides
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      {error ? (
        <Alert tone="danger" title="Could not load your dashboard" className="mt-6">
          <p>{error}</p>
          <button type="button" onClick={reload} className="mt-2 text-xs font-semibold underline underline-offset-2">
            Try again
          </button>
        </Alert>
      ) : null}

      {!loading && pendingPayments.length > 0 ? (
        <Alert
          tone="info"
          title={`${pendingPayments.length} ${pluralize(pendingPayments.length, 'payment is', 'payments are')} awaiting verification`}
          className="mt-6"
        >
          <p>
            Manual verification can take a little time. Access unlocks as soon as the store owner
            approves a payment.{' '}
            <Link to="/dashboard/payments" className="font-semibold underline underline-offset-2">
              View payment history
            </Link>
          </p>
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className={`flex size-10 items-center justify-center rounded-xl ${stat.tone}`}>
                <stat.icon className="size-5" aria-hidden="true" />
              </span>
            </div>
            {loading ? (
              <div className="mt-4 h-8 w-20 animate-pulse rounded bg-slate-100" />
            ) : (
              <p className="mt-4 font-display text-2xl font-semibold text-slate-950">{stat.value}</p>
            )}
            <p className="mt-1 text-xs font-semibold text-slate-600">{stat.label}</p>
            <p className="mt-0.5 text-[11px] text-slate-400">{stat.detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.2fr_0.8fr] xl:items-start">
        <section>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-950">Continue reading</h2>
              <p className="mt-1 text-xs text-slate-500">Guides with active access on your account.</p>
            </div>
            {uniqueOwned.length > 0 ? (
              <Link
                to="/dashboard/products"
                className="text-xs font-semibold text-brand-700 transition hover:text-brand-800"
              >
                View library
              </Link>
            ) : null}
          </div>

          <div className="mt-4">
            {loading ? (
              <div className="space-y-3">
                {[0, 1].map((item) => (
                  <div key={item} className="h-28 animate-pulse rounded-2xl bg-white" />
                ))}
              </div>
            ) : uniqueOwned.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Your shelf is empty"
                description="Buy a guide and once your UPI payment is approved it will appear here."
                action={
                  <Link to="/products" className={buttonClasses('primary', 'md')}>
                    Find your first guide
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {uniqueOwned.slice(0, 3).map((order) => (
                  <div
                    key={order.id}
                    className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                  >
                    <ProductCover
                      name={order.productName}
                      src={order.coverImageUrl}
                      className="aspect-[4/5] w-16 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-semibold text-slate-950">
                        {order.productName}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Purchased {formatDate(order.createdAt)} · {order.orderNumber}
                      </p>
                      <div className="mt-2">
                        <StatusBadge status={order.accessStatus ?? 'Active'} />
                      </div>
                    </div>
                    <Link
                      to={`/dashboard/read/${order.productId}`}
                      className={buttonClasses('primary', 'sm', 'shrink-0')}
                    >
                      <BookOpen className="size-3.5" aria-hidden="true" />
                      Read guide
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-950">Recent orders</h2>
              <Link to="/dashboard/orders" className="text-xs font-semibold text-brand-700 hover:text-brand-800">
                All orders
              </Link>
            </div>

            <div className="mt-4">
              {loading ? (
                <div className="space-y-3">
                  {[0, 1, 2].map((item) => (
                    <div key={item} className="h-12 animate-pulse rounded-xl bg-slate-50" />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="rounded-xl bg-slate-50 px-4 py-6 text-center">
                  <ShoppingBag className="mx-auto size-5 text-slate-400" aria-hidden="true" />
                  <p className="mt-2 text-xs font-medium text-slate-500">No orders yet</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {orders.slice(0, 4).map((order) => (
                    <li key={order.id}>
                      <Link
                        to={`/payment-status/${order.id}`}
                        className="flex items-center justify-between gap-3 py-3 transition hover:opacity-80"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-800">{order.productName}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">{formatDate(order.createdAt)}</p>
                        </div>
                        <StatusBadge status={order.status} className="shrink-0" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="font-display text-lg font-semibold text-slate-950">Quick actions</h2>
            <div className="mt-4 grid gap-2">
              <Link
                to="/dashboard/payments"
                className="flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <CreditCard className="size-4 text-slate-400" aria-hidden="true" />
                Payment history
              </Link>
              <Link
                to="/dashboard/profile"
                className="flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                <WalletCards className="size-4 text-slate-400" aria-hidden="true" />
                Account settings
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
