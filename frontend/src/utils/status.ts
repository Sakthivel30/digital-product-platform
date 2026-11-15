export type StatusTone = 'neutral' | 'warning' | 'success' | 'danger' | 'info';

const statusTones: Record<string, StatusTone> = {
  Draft: 'neutral',
  Archived: 'neutral',
  Published: 'success',
  Pending: 'warning',
  Paid: 'success',
  Rejected: 'danger',
  Cancelled: 'neutral',
  Active: 'success',
  Inactive: 'neutral',
  Revoked: 'danger',
  None: 'neutral',
};

export function statusTone(status: string | null | undefined): StatusTone {
  if (!status) return 'neutral';
  return statusTones[status] ?? 'info';
}

export const toneClasses: Record<StatusTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
  warning: 'bg-amber-50 text-amber-800 ring-amber-200',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  danger: 'bg-rose-50 text-rose-700 ring-rose-200',
  info: 'bg-sky-50 text-sky-700 ring-sky-200',
};

export const toneDotClasses: Record<StatusTone, string> = {
  neutral: 'bg-slate-400',
  warning: 'bg-amber-500',
  success: 'bg-emerald-500',
  danger: 'bg-rose-500',
  info: 'bg-sky-500',
};
