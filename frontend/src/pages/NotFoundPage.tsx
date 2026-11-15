import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { buttonClasses } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <Compass className="size-7" aria-hidden="true" />
      </span>
      <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">404</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-950">
        This page is off the shelf.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-slate-500">
        The page you were looking for does not exist or may have moved. Head back to the store or
        open your library.
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Link to="/" className={buttonClasses('primary', 'md')}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to home
        </Link>
        <Link to="/products" className={buttonClasses('outline', 'md')}>
          Browse guides
        </Link>
      </div>
    </div>
  );
}
