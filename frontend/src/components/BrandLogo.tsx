import { cn } from '../utils/cn';

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ink-950 text-brand-300 shadow-sm',
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="size-full" fill="none">
        <rect width="40" height="40" rx="10" fill="currentColor" opacity="0.04" />
        <path
          d="M11 9h12.5c4.7 0 8.5 3.8 8.5 8.5V31H20c-5 0-9-4-9-9V9Z"
          fill="currentColor"
          opacity="0.92"
        />
        <path
          d="M17 16h10M17 21h10M17 26h6"
          stroke="var(--color-ink-950)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function BrandLogo({
  dark = false,
  className,
  showTagline = false,
}: {
  dark?: boolean;
  className?: string;
  showTagline?: boolean;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandMark className={cn(dark && 'bg-white/10 text-brand-300')} />
      <span className="leading-none">
        <span
          className={cn(
            'block font-display text-lg font-semibold tracking-tight',
            dark ? 'text-white' : 'text-slate-950',
          )}
        >
          PageVault
        </span>
        {showTagline ? (
          <span
            className={cn(
              'mt-1 block text-[10px] font-medium uppercase tracking-[0.18em]',
              dark ? 'text-white/50' : 'text-slate-400',
            )}
          >
            Digital guides
          </span>
        ) : null}
      </span>
    </span>
  );
}
