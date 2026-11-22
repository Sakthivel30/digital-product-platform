import { Link } from 'react-router-dom';
import { ArrowUpRight, FileText, IndianRupee, Sparkles } from 'lucide-react';
import { usePayNow } from '../hooks/usePayNow';
import type { Product } from '../types';
import { formatCurrency } from '../utils/format';
import { Button } from './ui/Button';
import { ProductCover } from './ProductCover';

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const payNow = usePayNow();

  return (
    <div className="group relative flex flex-col [perspective:1600px]">
      <div
        aria-hidden="true"
        className="absolute inset-x-7 -bottom-3.5 top-5 rounded-[1.9rem] border border-slate-200/70 bg-white/60 shadow-[0_18px_35px_-30px_rgba(7,18,15,0.6)] transition-all duration-300 group-hover:-bottom-5 group-hover:inset-x-9"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-3.5 -bottom-1.5 top-2.5 rounded-[1.9rem] border border-slate-200/80 bg-white/80 shadow-sm transition-all duration-300 group-hover:-bottom-2.5 group-hover:inset-x-5"
      />

      <article className="relative flex flex-1 flex-col rounded-[1.75rem] border border-slate-200/80 bg-gradient-to-b from-white via-white to-slate-50/80 p-3 shadow-[0_30px_60px_-35px_rgba(7,18,15,0.55)] ring-1 ring-white/60 transition-all duration-300 group-hover:[transform:translateY(-0.5rem)_rotateX(2deg)] group-hover:shadow-[0_45px_80px_-38px_rgba(7,18,15,0.6)] motion-reduce:transform-none motion-reduce:group-hover:transform-none">
        <Link
          to={`/products/${product.id}`}
          aria-label={`View details for ${product.name}`}
          className="relative block"
        >
          <ProductCover
            name={product.name}
            src={product.coverImageUrl}
            className="aspect-[4/5] rounded-[1.25rem] shadow-[0_18px_30px_-22px_rgba(7,18,15,0.65)]"
            priority={priority}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[1.25rem] bg-gradient-to-tr from-transparent via-white/0 to-white/30 opacity-0 mix-blend-overlay transition-opacity duration-300 group-hover:opacity-100"
          />
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-ink-950/55 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">
            <FileText className="size-3" aria-hidden="true" />
            PDF guide
          </span>
          <span className="absolute bottom-3 right-3 rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-sm font-semibold text-slate-950 shadow-[0_10px_24px_-14px_rgba(7,18,15,0.7)] backdrop-blur-md">
            {formatCurrency(product.price)}
          </span>
        </Link>

        <div className="flex flex-1 flex-col px-2 pb-1 pt-4">
          <Link to={`/products/${product.id}`}>
            <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug text-slate-950 transition-colors group-hover:text-brand-800">
              {product.name}
            </h3>
          </Link>
          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-slate-500">{product.description}</p>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-200/70 pt-3.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Instant access
            </span>
            <Link
              to={`/products/${product.id}`}
              aria-label={`View details for ${product.name}`}
              className="flex size-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs transition-all duration-300 group-hover:border-brand-600 group-hover:bg-brand-600 group-hover:text-white group-hover:shadow-[0_10px_20px_-10px_rgba(8,144,102,0.8)]"
            >
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <Button
            size="sm"
            onClick={() => payNow(product.id)}
            className="mt-3 w-full"
            icon={<IndianRupee className="size-3.5" aria-hidden="true" />}
          >
            Pay {formatCurrency(product.price)}
          </Button>
        </div>
      </article>
    </div>
  );
}
