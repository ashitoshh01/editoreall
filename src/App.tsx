import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from '@/features/auth/AuthContext';
import { HomePage } from '@/pages/Home/HomePage';
import { ProtectedAdminRoute } from '@/components/admin/ProtectedAdminRoute';
import { AdminLayout } from '@/components/admin/AdminLayout';

// Route-level code splitting keeps admin bundles completely separate from public visitors.
const AdminLoginPage = lazy(() =>
  import('@/pages/Admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminOverviewPage = lazy(() =>
  import('@/pages/Admin/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage }))
);
const AdminEnquiriesPage = lazy(() =>
  import('@/pages/Admin/AdminEnquiriesPage').then((m) => ({ default: m.AdminEnquiriesPage }))
);
const AdminEnquiryDetailPage = lazy(() =>
  import('@/pages/Admin/AdminEnquiryDetailPage').then((m) => ({
    default: m.AdminEnquiryDetailPage,
  }))
);
const AdminPortfolioPage = lazy(() =>
  import('@/pages/Admin/AdminPortfolioPage').then((m) => ({ default: m.AdminPortfolioPage }))
);
const AdminReelsPage = lazy(() =>
  import('@/pages/Admin/AdminReelsPage').then((m) => ({ default: m.AdminReelsPage }))
);
const AdminServicesPage = lazy(() =>
  import('@/pages/Admin/AdminServicesPage').then((m) => ({ default: m.AdminServicesPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/Admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FDF8F4]">
      <Loader2 className="h-6 w-6 animate-spin text-[#FE2806]" />
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<AdminFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route element={<ProtectedAdminRoute />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="enquiries" element={<AdminEnquiriesPage />} />
                  <Route path="enquiries/:id" element={<AdminEnquiryDetailPage />} />
                  <Route path="portfolio" element={<AdminPortfolioPage />} />
                  <Route path="reels" element={<AdminReelsPage />} />
                  <Route path="services" element={<AdminServicesPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>
              </Route>
              <Route path="*" element={<HomePage />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
export default App;
