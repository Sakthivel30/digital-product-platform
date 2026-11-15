import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Product } from '../types';
import { formatCurrency } from '../utils/format';
import { ProductCover } from './ProductCover';

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  return (
    <Link
      to={`/products/${product.id}`}
      className="group flex flex-col rounded-3xl border border-slate-200 bg-white p-3 shadow-xs transition duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-card"
    >
      <ProductCover
        name={product.name}
        src={product.coverImageUrl}
        className="aspect-[4/5] rounded-2xl"
        priority={priority}
      />
      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
        <h3 className="line-clamp-2 font-display text-base font-semibold leading-snug text-slate-950 transition group-hover:text-brand-800">
          {product.name}
        </h3>
        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-slate-500">{product.description}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-base font-semibold text-slate-950">{formatCurrency(product.price)}</span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
            View guide
            <ArrowUpRight
              className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
