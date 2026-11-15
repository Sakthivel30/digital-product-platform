import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ScrollManager } from './components/ScrollManager';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastProvider } from './components/ui/Toast';
import { AuthProvider } from './hooks/useAuth';
import { PublicLayout } from './layouts/PublicLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AdminLayout } from './layouts/AdminLayout';

const HomePage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })));
const ProductsPage = lazy(() =>
  import('./pages/ProductsPage').then((module) => ({ default: module.ProductsPage })),
);
const ProductDetailsPage = lazy(() =>
  import('./pages/ProductDetailsPage').then((module) => ({ default: module.ProductDetailsPage })),
);
const LoginPage = lazy(() => import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })));
const RegisterPage = lazy(() =>
  import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })),
);
const CheckoutPage = lazy(() =>
  import('./pages/CheckoutPage').then((module) => ({ default: module.CheckoutPage })),
);
const PaymentPage = lazy(() =>
  import('./pages/PaymentPage').then((module) => ({ default: module.PaymentPage })),
);
const PaymentStatusPage = lazy(() =>
  import('./pages/PaymentStatusPage').then((module) => ({ default: module.PaymentStatusPage })),
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
);
const DashboardHome = lazy(() =>
  import('./pages/dashboard/DashboardHome').then((module) => ({ default: module.DashboardHome })),
);
const MyProductsPage = lazy(() =>
  import('./pages/dashboard/MyProductsPage').then((module) => ({ default: module.MyProductsPage })),
);
const OrdersPage = lazy(() =>
  import('./pages/dashboard/OrdersPage').then((module) => ({ default: module.OrdersPage })),
);
const PaymentsPage = lazy(() =>
  import('./pages/dashboard/PaymentsPage').then((module) => ({ default: module.PaymentsPage })),
);
const ProfilePage = lazy(() =>
  import('./pages/dashboard/ProfilePage').then((module) => ({ default: module.ProfilePage })),
);
const ReadPdfPage = lazy(() =>
  import('./pages/dashboard/ReadPdfPage').then((module) => ({ default: module.ReadPdfPage })),
);
const AdminDashboard = lazy(() =>
  import('./pages/admin/AdminDashboard').then((module) => ({ default: module.AdminDashboard })),
);
const AdminProductsPage = lazy(() =>
  import('./pages/admin/AdminProductsPage').then((module) => ({ default: module.AdminProductsPage })),
);
const AdminProductFormPage = lazy(() =>
  import('./pages/admin/AdminProductFormPage').then((module) => ({ default: module.AdminProductFormPage })),
);
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminOrdersPage').then((module) => ({ default: module.AdminOrdersPage })),
);
const AdminPaymentsPage = lazy(() =>
  import('./pages/admin/AdminPaymentsPage').then((module) => ({ default: module.AdminPaymentsPage })),
);
const AdminCustomersPage = lazy(() =>
  import('./pages/admin/AdminCustomersPage').then((module) => ({ default: module.AdminCustomersPage })),
);
const AdminPaymentSettingsPage = lazy(() =>
  import('./pages/admin/AdminPaymentSettingsPage').then((module) => ({
    default: module.AdminPaymentSettingsPage,
  })),
);

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ScrollManager />
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/:id" element={<ProductDetailsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<PublicLayout />}>
              <Route path="/checkout/:productId" element={<CheckoutPage />} />
              <Route path="/payment/:orderId" element={<PaymentPage />} />
              <Route path="/payment-status/:orderId" element={<PaymentStatusPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<DashboardHome />} />
              <Route path="/dashboard/products" element={<MyProductsPage />} />
              <Route path="/dashboard/orders" element={<OrdersPage />} />
              <Route path="/dashboard/payments" element={<PaymentsPage />} />
              <Route path="/dashboard/profile" element={<ProfilePage />} />
              <Route path="/dashboard/read/:productId" element={<ReadPdfPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute requireAdmin />}>
            <Route element={<AdminLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/products" element={<AdminProductsPage />} />
              <Route path="/admin/products/create" element={<AdminProductFormPage />} />
              <Route path="/admin/products/:id/edit" element={<AdminProductFormPage />} />
              <Route path="/admin/orders" element={<AdminOrdersPage />} />
              <Route path="/admin/payments" element={<AdminPaymentsPage />} />
              <Route
                path="/admin/payments/pending"
                element={<Navigate to="/admin/payments?status=Pending" replace />}
              />
              <Route path="/admin/customers" element={<AdminCustomersPage />} />
              <Route path="/admin/payment-settings" element={<AdminPaymentSettingsPage />} />
              <Route path="/admin/profile" element={<ProfilePage />} />
            </Route>
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}
