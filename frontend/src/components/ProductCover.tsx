import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { useAssetUrl } from '../hooks/useAssetUrl';
import { cn } from '../utils/cn';
import { coverPalette } from '../utils/cover';
import { initials } from '../utils/format';

interface ProductCoverProps {
  name: string;
  src?: string | null;
  className?: string;
  authenticated?: boolean;
  priority?: boolean;
}

export function ProductCover({
  name,
  src,
  className,
  authenticated = false,
  priority = false,
}: ProductCoverProps) {
  const { url, loading } = useAssetUrl(src ?? null, authenticated);
  const [imageFailed, setImageFailed] = useState(false);
  const palette = coverPalette(name);

  if (url && !imageFailed) {
    return (
      <div className={cn('relative overflow-hidden bg-slate-100', className)}>
        <img
          src={url}
          alt={`${name} cover`}
          className="size-full object-cover"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setImageFailed(true)}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div
        className={cn('animate-pulse bg-gradient-to-br from-slate-200 to-slate-100', className)}
        aria-label="Loading cover image"
      />
    );
  }

  return (
    <div
      className={cn(
        'relative flex flex-col justify-between overflow-hidden bg-gradient-to-br p-5 text-white',
        palette.background,
        className,
      )}
      role="img"
      aria-label={`${name} cover`}
    >
      <div className={cn('absolute -right-10 -top-10 size-32 rounded-full blur-2xl', palette.glow)} />
      <div className="absolute -bottom-14 -left-10 size-36 rounded-full border border-white/10" />
      <div className="absolute bottom-8 right-5 opacity-[0.07]">
        <BookOpen className="size-24" aria-hidden="true" />
      </div>

      <div className="relative flex items-center justify-between">
        <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-white/55">
          PageVault guide
        </span>
        <span className="flex size-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-xs font-bold text-white/80">
          {initials(name)}
        </span>
      </div>

      <div className="relative">
        <p className={cn('text-[10px] font-semibold uppercase tracking-[0.2em]', palette.accent)}>
          Digital PDF
        </p>
        <h3 className={cn('mt-2 font-display text-xl font-semibold leading-snug', palette.text)}>
          {name}
        </h3>
        <div className="mt-3 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.16em] text-white/45">
          <span className="h-px w-6 bg-white/30" />
          Read anywhere
        </div>
      </div>
    </div>
  );
}
