import { Link } from 'react-router-dom';
import { BookOpen, LockKeyhole, ShieldAlert } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { ProductCover } from '../../components/ProductCover';
import { buttonClasses } from '../../components/ui/Button';
import { Alert, EmptyState } from '../../components/ui/Feedback';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { orderService } from '../../services/orders';
import { formatDate } from '../../utils/format';

export function MyProductsPage() {
  useDocumentTitle('My products');
  const { data: orders, loading, error, reload } = useAsyncData(() => orderService.getMine(), []);

  const active = (orders ?? []).filter((order) => order.accessStatus === 'Active');
  const unique = active.filter(
    (order, index) => active.findIndex((item) => item.productId === order.productId) === index,
  );
  const revoked = (orders ?? []).filter((order) => order.accessStatus === 'Revoked');

  return (
    <div>
      <PageHeader
        eyebrow="My library"
        title="My products"
        description="Guides with active access. Open any guide in the secure reader from here."
        actions={
          <Link to="/products" className={buttonClasses('primary', 'md')}>
            Browse guides
          </Link>
        }
      />

      <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <LockKeyhole className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
        <p className="text-[11px] leading-5 text-slate-500">
          Your guides are streamed privately for your signed-in account. There is no public PDF link to
          share.
        </p>
      </div>

      {error ? (
        <Alert tone="danger" title="Could not load your library" className="mt-6">
          <p>{error}</p>
          <button type="button" onClick={reload} className="mt-2 text-xs font-semibold underline underline-offset-2">
            Try again
          </button>
        </Alert>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="rounded-2xl border border-slate-200 bg-white p-3">
                <div className="aspect-[4/3] animate-pulse rounded-xl bg-slate-100" />
                <div className="space-y-3 p-3">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : unique.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No active guides yet"
            description="Once a payment is approved, the guide appears here. Pending payments can be checked from your payment history."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link to="/products" className={buttonClasses('primary', 'md')}>
                  Explore guides
                </Link>
                <Link to="/dashboard/payments" className={buttonClasses('outline', 'md')}>
                  Check payments
                </Link>
              </div>
            }
          />
        ) : (
          <>
            <p className="mb-4 text-xs font-medium text-slate-400">
              {unique.length} {unique.length === 1 ? 'guide' : 'guides'} in your library
            </p>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {unique.map((order) => (
                <article
                  key={order.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3 shadow-xs transition hover:border-slate-300 hover:shadow-soft"
                >
                  <ProductCover
                    name={order.productName}
                    src={order.coverImageUrl}
                    className="aspect-[4/3] rounded-xl"
                  />
                  <div className="flex flex-1 flex-col p-3">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="line-clamp-2 font-display text-sm font-semibold leading-snug text-slate-950">
                        {order.productName}
                      </h2>
                      <StatusBadge status={order.accessStatus} className="shrink-0" />
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Access since {formatDate(order.createdAt)} · {order.orderNumber}
                    </p>
                    <Link
                      to={`/dashboard/read/${order.productId}`}
                      className={buttonClasses('primary', 'sm', 'mt-4 w-full')}
                    >
                      <BookOpen className="size-3.5" aria-hidden="true" />
                      Read guide
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      {!loading && revoked.length > 0 ? (
        <section className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 size-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-rose-900">Revoked access</h2>
              <p className="mt-1 text-xs leading-5 text-rose-700">
                These guides are no longer accessible. If a payment was rejected and you believe this
                is a mistake, contact support with the order number.
              </p>
              <ul className="mt-3 space-y-1.5">
                {revoked.map((order) => (
                  <li key={order.id} className="flex flex-wrap items-center gap-2 text-xs text-rose-800">
                    <span className="font-medium">{order.productName}</span>
                    <span className="text-rose-400">·</span>
                    <span className="font-mono text-[11px]">{order.orderNumber}</span>
                    <Link
                      to={`/payment-status/${order.id}`}
                      className="font-semibold underline underline-offset-2"
                    >
                      View order
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
