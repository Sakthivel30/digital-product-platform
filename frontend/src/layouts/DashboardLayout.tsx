import { Outlet } from 'react-router-dom';
import {
  BookOpen,
  CreditCard,
  LayoutDashboard,
  ReceiptText,
  UserRound,
} from 'lucide-react';
import { AppShell } from './AppShell';
import type { ShellNavItem } from './AppShell';

const navItems: ShellNavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/products', label: 'My products', icon: BookOpen },
  { to: '/dashboard/orders', label: 'Orders', icon: ReceiptText },
  { to: '/dashboard/payments', label: 'Payment history', icon: CreditCard },
  { to: '/dashboard/profile', label: 'Profile', icon: UserRound },
];

export function DashboardLayout() {
  return (
    <AppShell navItems={navItems} workspaceLabel="My library">
      <Outlet />
    </AppShell>
  );
}
