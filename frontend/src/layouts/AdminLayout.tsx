import { Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  QrCode,
  ShoppingBag,
  UserRound,
  Users,
  WalletCards,
} from 'lucide-react';
import { AppShell } from './AppShell';
import type { ShellNavItem } from './AppShell';

const navItems: ShellNavItem[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/payments', label: 'Payments', icon: WalletCards },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/payment-settings', label: 'Payment settings', icon: QrCode },
  { to: '/admin/profile', label: 'Profile', icon: UserRound },
];

export function AdminLayout() {
  return (
    <AppShell navItems={navItems} workspaceLabel="Admin studio">
      <Outlet />
    </AppShell>
  );
}
