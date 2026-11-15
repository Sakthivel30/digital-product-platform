interface RedirectLocation {
  pathname?: string;
  search?: string;
}

interface RedirectState {
  from?: RedirectLocation | null;
}

export function getRedirectPath(state: unknown, fallback: string): string {
  const from = (state as RedirectState | null)?.from;
  const pathname = from?.pathname;

  if (!pathname || pathname === '/login' || pathname === '/register') {
    return fallback;
  }

  return `${pathname}${from?.search ?? ''}`;
}
