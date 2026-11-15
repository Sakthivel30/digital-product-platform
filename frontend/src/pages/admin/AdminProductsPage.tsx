import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArrowUpRight,
  BookOpen,
  Eye,
  EyeOff,
  FileWarning,
  Package,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { ProductCover } from '../../components/ProductCover';
import { Button, buttonClasses } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert, EmptyState } from '../../components/ui/Feedback';
import { inputClass } from '../../components/ui/Form';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useToast } from '../../components/ui/Toast';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { adminService } from '../../services/admin';
import { getApiErrorMessage } from '../../services/api';
import type { Product, ProductStatus } from '../../types';
import { cn } from '../../utils/cn';
import { formatCurrency } from '../../utils/format';

const filters: Array<{ label: string; value: ProductStatus | 'All' }> = [
  { label: 'All', value: 'All' },
  { label: 'Published', value: 'Published' },
  { label: 'Draft', value: 'Draft' },
  { label: 'Archived', value: 'Archived' },
];

export function AdminProductsPage() {
  useDocumentTitle('Products');
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [status, setStatus] = useState<ProductStatus | 'All'>('All');
  const [actionId, setActionId] = useState<string | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Product | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const { data: products, loading, error, reload } = useAsyncData(
    () =>
      adminService.getProducts({
        search: debouncedSearch.trim() || undefined,
        status: status === 'All' ? undefined : status,
      }),
    [debouncedSearch, status],
  );

  const runAction = async (id: string, action: 'publish' | 'unpublish') => {
    setActionId(id);
    setActionError(null);

    try {
      const updated =
        action === 'publish'
          ? await adminService.publishProduct(id)
          : await adminService.unpublishProduct(id);
      showToast(
        action === 'publish' ? `"${updated.name}" is now live.` : `"${updated.name}" moved to drafts.`,
        'success',
      );
      reload();
    } catch (caught) {
      setActionError(getApiErrorMessage(caught));
    } finally {
      setActionId(null);
    }
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    setArchiving(true);
    setActionError(null);

    try {
      await adminService.archiveProduct(archiveTarget.id);
      showToast(`"${archiveTarget.name}" archived.`, 'success');
      setArchiveTarget(null);
      reload();
    } catch (caught) {
      setActionError(getApiErrorMessage(caught));
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Catalog"
        title="Products"
        description="Create guides, upload private PDFs and covers, then publish when everything is ready."
        actions={
          <Link to="/admin/products/create" className={buttonClasses('primary', 'md')}>
            <Plus className="size-4" aria-hidden="true" />
            Add product
          </Link>
        }
      />

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {filters.map((item) => {
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setStatus(item.value)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                  status === item.value
                    ? 'border-brand-200 bg-brand-50 text-brand-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <label htmlFor="admin-product-search" className="sr-only">
            Search products
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id="admin-product-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search products…"
            className={`${inputClass} pl-9`}
          />
        </div>
      </div>

      {actionError ? (
        <Alert tone="danger" className="mt-4">
          {actionError}
        </Alert>
      ) : null}

      {error ? (
        <Alert tone="danger" title="Could not load products" className="mt-6">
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
              <div key={item} className="h-20 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : !products || products.length === 0 ? (
          <EmptyState
            icon={Package}
            title={debouncedSearch || status !== 'All' ? 'No matching products' : 'No products yet'}
            description={
              debouncedSearch || status !== 'All'
                ? 'Try clearing your filters or using a different search term.'
                : 'Create your first guide, then upload its PDF and publish it when ready.'
            }
            action={
              debouncedSearch || status !== 'All' ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setStatus('All');
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Link to="/admin/products/create" className={buttonClasses('primary', 'md')}>
                  <Plus className="size-4" aria-hidden="true" />
                  Create a product
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] uppercase tracking-wide text-slate-400">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Product</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Price</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">PDF</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product.id} className="transition hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <ProductCover
                            name={product.name}
                            src={product.coverImageUrl}
                            className="aspect-[4/5] w-10 shrink-0 rounded-md"
                            authenticated
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/admin/products/${product.id}/edit`}
                              className="block max-w-72 truncate font-medium text-slate-900 hover:underline"
                            >
                              {product.name}
                            </Link>
                            <p className="mt-0.5 line-clamp-1 max-w-72 text-[11px] text-slate-400">
                              {product.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {formatCurrency(product.price)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={product.status} />
                      </td>
                      <td className="px-4 py-3">
                        {product.hasPdf ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                            <BookOpen className="size-3.5" aria-hidden="true" />
                            Uploaded
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600">
                            <FileWarning className="size-3.5" aria-hidden="true" />
                            Missing
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {product.status === 'Published' ? (
                            <a
                              href={`/products/${product.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className={buttonClasses('ghost', 'sm', 'px-2')}
                              title="View public page"
                            >
                              <ArrowUpRight className="size-3.5" aria-hidden="true" />
                            </a>
                          ) : null}
                          <Link
                            to={`/admin/products/${product.id}/edit`}
                            className={buttonClasses('ghost', 'sm', 'px-2')}
                            title="Edit product"
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                          </Link>
                          {product.status !== 'Archived' ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2"
                              loading={actionId === product.id}
                              onClick={() =>
                                runAction(product.id, product.status === 'Published' ? 'unpublish' : 'publish')
                              }
                              title={product.status === 'Published' ? 'Unpublish' : 'Publish'}
                            >
                              {product.status === 'Published' ? (
                                <EyeOff className="size-3.5" aria-hidden="true" />
                              ) : (
                                <Eye className="size-3.5" aria-hidden="true" />
                              )}
                            </Button>
                          ) : null}
                          {product.status !== 'Archived' ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="px-2 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                              onClick={() => setArchiveTarget(product)}
                              title="Archive product"
                            >
                              <Archive className="size-3.5" aria-hidden="true" />
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 lg:hidden">
              {products.map((product) => (
                <article key={product.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex gap-3">
                    <ProductCover
                      name={product.name}
                      src={product.coverImageUrl}
                      className="aspect-[4/5] w-16 shrink-0 rounded-lg"
                      authenticated
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/admin/products/${product.id}/edit`}
                          className="font-display text-sm font-semibold leading-snug text-slate-950"
                        >
                          {product.name}
                        </Link>
                        <StatusBadge status={product.status} className="shrink-0" />
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-700">
                        {formatCurrency(product.price)}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {product.hasPdf ? 'PDF uploaded' : 'PDF missing'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    <Link
                      to={`/admin/products/${product.id}/edit`}
                      className={buttonClasses('outline', 'sm', 'flex-1')}
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Edit
                    </Link>
                    {product.status !== 'Archived' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        loading={actionId === product.id}
                        onClick={() =>
                          runAction(product.id, product.status === 'Published' ? 'unpublish' : 'publish')
                        }
                      >
                        {product.status === 'Published' ? 'Unpublish' : 'Publish'}
                      </Button>
                    ) : null}
                    {product.status !== 'Archived' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-rose-600"
                        onClick={() => setArchiveTarget(product)}
                      >
                        <Archive className="size-3.5" aria-hidden="true" />
                        Archive
                      </Button>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive this product?"
        description={
          archiveTarget
            ? `"${archiveTarget.name}" will be hidden from the store and cannot be published again. Existing customer access is not affected.`
            : undefined
        }
        confirmLabel="Archive product"
        tone="danger"
        loading={archiving}
        onConfirm={handleArchive}
        onCancel={() => {
          if (!archiving) setArchiveTarget(null);
        }}
      />
    </div>
  );
}
