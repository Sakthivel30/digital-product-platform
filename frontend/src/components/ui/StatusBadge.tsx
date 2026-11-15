import { cn } from '../../utils/cn';
import { statusTone, toneClasses, toneDotClasses } from '../../utils/status';

const labels: Record<string, string> = {
  Paid: 'Paid',
  Pending: 'Pending',
  Rejected: 'Rejected',
  Active: 'Active',
  Inactive: 'Inactive',
  Revoked: 'Revoked',
  Draft: 'Draft',
  Published: 'Published',
  Archived: 'Archived',
  Cancelled: 'Cancelled',
  None: 'No access',
  Success: 'Success',
};

export function StatusBadge({
  status,
  className,
}: {
  status: string | null | undefined;
  className?: string;
}) {
  const tone = statusTone(status);
  const label = status ? (labels[status] ?? status) : 'Unknown';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset',
        toneClasses[tone],
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', toneDotClasses[tone])} aria-hidden="true" />
      {label}
    </span>
  );
}
