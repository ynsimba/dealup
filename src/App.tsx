import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { getRouterBasename } from '@/lib/router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'

import { HomePage } from '@/pages/HomePage'
import { SearchPage } from '@/pages/SearchPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { AuthCallbackPage } from '@/pages/auth/AuthCallbackPage'
import { CheckEmailPage } from '@/pages/auth/CheckEmailPage'
import { ListingDetailPage } from '@/pages/listings/ListingDetailPage'
import { CreateListingPage } from '@/pages/listings/CreateListingPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { MyListingsPage } from '@/pages/dashboard/MyListingsPage'
import { FavoritesPage } from '@/pages/dashboard/FavoritesPage'
import { ProfilePage } from '@/pages/dashboard/ProfilePage'
import { EditListingPage } from '@/pages/listings/EditListingPage'
import { TermsPage } from '@/pages/legal/TermsPage'
import { PrivacyPage } from '@/pages/legal/PrivacyPage'
import { KycPage } from '@/pages/dashboard/KycPage'
import { ChangePasswordPage } from '@/pages/dashboard/ChangePasswordPage'
import { MessagesPage } from '@/pages/MessagesPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { AdminKycPage } from '@/pages/admin/AdminKycPage'
import { AdminListingsPage } from '@/pages/admin/AdminListingsPage'
import { AdminFlashSalesPage } from '@/pages/admin/AdminFlashSalesPage'
import { AdminPromoSectionsPage } from '@/pages/admin/AdminPromoSectionsPage'
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage'
import { AdminSponsoredPage } from '@/pages/admin/AdminSponsoredPage'
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage'
import { AdminUserDetailPage } from '@/pages/admin/AdminUserDetailPage'
import { SellerProfilePage } from '@/pages/sellers/SellerProfilePage'
import { SearchAlertsPage } from '@/pages/dashboard/SearchAlertsPage'
import { SecurityPage } from '@/pages/dashboard/SecurityPage'
import { FloatingChatWidget } from '@/components/chat/FloatingChatWidget'
import { AuthProvider } from '@/components/auth/AuthProvider'
import { RouteSeo } from '@/components/seo'
import { BehaviorTracker } from '@/components/tracking/BehaviorTracker'
import { PwaManager } from '@/components/pwa/PwaManager'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename={getRouterBasename()}>
        <AuthProvider>
          <RouteSeo />
          <BehaviorTracker />
          <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/listings/new" element={<CreateListingPage />} />
          <Route path="/dashboard/listings/:id/edit" element={<EditListingPage />} />
          <Route path="/listings/:id" element={<ListingDetailPage />} />
          <Route path="/vendeur/:sellerId" element={<SellerProfilePage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />

          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
          <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/auth/check-email" element={<CheckEmailPage />} />

          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/dashboard/listings" element={<MyListingsPage />} />
          <Route path="/dashboard/favorites" element={<FavoritesPage />} />
          <Route path="/dashboard/kyc" element={<KycPage />} />
          <Route path="/dashboard/password" element={<ChangePasswordPage />} />
          <Route path="/dashboard/profile" element={<ProfilePage />} />
          <Route path="/dashboard/alerts" element={<SearchAlertsPage />} />
          <Route path="/dashboard/security" element={<SecurityPage />} />

          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/messages/:conversationId" element={<MessagesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/kyc" element={<AdminKycPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/users/:userId" element={<AdminUserDetailPage />} />
          <Route path="/admin/listings" element={<AdminListingsPage />} />
          <Route path="/admin/flash-sales" element={<AdminFlashSalesPage />} />
          <Route path="/admin/promo-sections" element={<AdminPromoSectionsPage />} />
          <Route path="/admin/sponsored" element={<AdminSponsoredPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
          </Routes>
          <FloatingChatWidget />
          {import.meta.env.PROD ? <PwaManager /> : null}
        </AuthProvider>
      </BrowserRouter>
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  )
}
