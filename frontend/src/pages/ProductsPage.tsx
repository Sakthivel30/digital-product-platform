import { useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { Alert, EmptyState } from '../components/ui/Feedback';
import { inputClass } from '../components/ui/Form';
import { useAsyncData } from '../hooks/useAsyncData';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { productService } from '../services/products';

export function ProductsPage() {
  useDocumentTitle('Browse guides');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const { data: products, loading, error, reload } = useAsyncData(
    () => productService.list(debouncedSearch),
    [debouncedSearch],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
          The library
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
          Practical guides, ready when you are.
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          Every guide is a focused PDF with clear steps. Pay once with UPI and read it in your private
          library after verification.
        </p>
      </div>

      <div className="mt-8 max-w-md">
        <label htmlFor="product-search" className="sr-only">
          Search guides
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id="product-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search guides…"
            className={`${inputClass} pl-10`}
          />
        </div>
      </div>

      <div className="mt-8">
        {error ? (
          <Alert tone="danger" title="Could not load guides">
            <p>{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-2 text-xs font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </Alert>
        ) : loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="rounded-3xl border border-slate-200 bg-white p-3">
                <div className="aspect-[4/5] animate-pulse rounded-2xl bg-slate-100" />
                <div className="space-y-3 px-2 py-4">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : !products || products.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={debouncedSearch ? 'No guides match your search' : 'No guides published yet'}
            description={
              debouncedSearch
                ? 'Try a different term or browse the full library.'
                : 'The store owner is still preparing the first guides. Please check back soon.'
            }
          />
        ) : (
          <>
            <p className="mb-5 text-xs font-medium text-slate-400">
              {products.length} {products.length === 1 ? 'guide' : 'guides'}
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 4} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
