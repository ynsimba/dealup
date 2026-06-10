import { Link } from 'react-router-dom'
import { PlusCircle, Package, Heart, MessageCircle, Shield, User, Bell, Lock } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Avatar, VerificationBadge } from '@/components/ui'
import { KycBanner } from '@/components/kyc/KycBanner'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminStatCard,
  AdminPageHeader,
} from '@/components/admin/AdminWidgets'
import { useAuth, useUserListings, useFavorites, useConversations } from '@/hooks'

function DashboardContent() {
  const { profile, isVerified } = useAuth()
  const { data: listings, isLoading: loadingListings } = useUserListings()
  const { data: favorites, isLoading: loadingFavorites } = useFavorites()
  const { data: conversations, isLoading: loadingConversations } = useConversations()

  const stats = [
    { label: 'Annonces', value: listings?.length || 0, icon: Package, to: '/dashboard/listings', isLoading: loadingListings },
    { label: 'Favoris', value: favorites?.length || 0, icon: Heart, to: '/dashboard/favorites', isLoading: loadingFavorites },
    { label: 'Messages', value: conversations?.length || 0, icon: MessageCircle, to: '/messages', isLoading: loadingConversations },
  ]

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Tableau de bord"
        description="Vue d'ensemble de votre activité sur DEALUP."
      />

      <AdminWidget>
        <AdminWidgetBody className="flex items-center gap-4">
          <Avatar src={profile?.avatar_url} name={profile?.full_name} size="lg" />
          <div>
            <p className="text-base md:text-lg font-black text-black tracking-tight">
              {profile?.full_name || 'Mon profil'}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">{profile?.email}</p>
            <VerificationBadge status={profile?.verification_status || 'unverified'} className="mt-2" />
          </div>
        </AdminWidgetBody>
      </AdminWidget>

      <KycBanner />

      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-3">
        {stats.map(({ label, value, icon, to, isLoading }) => (
          <Link key={label} to={to}>
            <AdminStatCard label={label} value={value} icon={icon} isLoading={isLoading} />
          </Link>
        ))}
      </div>

      <Link to="/dashboard/profile">
        <AdminWidget className="hover:border-black transition-colors">
          <AdminWidgetBody className="flex items-center gap-4 py-5">
            <div className="w-10 h-10 bg-[#f7f7f7] border border-gray-200 flex items-center justify-center shrink-0">
              <User className="h-5 w-5 text-black stroke-[1.5]" />
            </div>
            <div>
              <p className="text-sm font-black text-black">Mon profil</p>
              <p className="text-xs text-gray-500 mt-1">Nom, téléphone, photo</p>
            </div>
          </AdminWidgetBody>
        </AdminWidget>
      </Link>

      <Link to="/dashboard/alerts">
        <AdminWidget className="hover:border-black transition-colors">
          <AdminWidgetBody className="flex items-center gap-4 py-5">
            <div className="w-10 h-10 bg-[#f7f7f7] border border-gray-200 flex items-center justify-center shrink-0">
              <Bell className="h-5 w-5 text-black stroke-[1.5]" />
            </div>
            <div>
              <p className="text-sm font-black text-black">Alertes recherche</p>
              <p className="text-xs text-gray-500 mt-1">Notifications sur vos critères</p>
            </div>
          </AdminWidgetBody>
        </AdminWidget>
      </Link>

      <Link to="/dashboard/security">
        <AdminWidget className="hover:border-black transition-colors">
          <AdminWidgetBody className="flex items-center gap-4 py-5">
            <div className="w-10 h-10 bg-[#f7f7f7] border border-gray-200 flex items-center justify-center shrink-0">
              <Lock className="h-5 w-5 text-black stroke-[1.5]" />
            </div>
            <div>
              <p className="text-sm font-black text-black">Sécurité & RGPD</p>
              <p className="text-xs text-gray-500 mt-1">2FA, push, export, suppression</p>
            </div>
          </AdminWidgetBody>
        </AdminWidget>
      </Link>

      {isVerified ? (
        <Link to="/listings/new">
          <AdminWidget className="hover:border-black transition-colors">
            <AdminWidgetBody className="flex items-center gap-4 py-5">
              <div className="w-10 h-10 bg-[#f7f7f7] border border-gray-200 flex items-center justify-center shrink-0">
                <PlusCircle className="h-5 w-5 text-black stroke-[1.5]" />
              </div>
              <div>
                <p className="text-sm font-black text-black">Créer une annonce</p>
                <p className="text-xs text-gray-500 mt-1">Vendez ou louez un produit</p>
              </div>
            </AdminWidgetBody>
          </AdminWidget>
        </Link>
      ) : (
        <Link to="/dashboard/kyc">
          <AdminWidget className="hover:border-black transition-colors">
            <AdminWidgetBody className="flex items-center gap-4 py-5">
              <div className="w-10 h-10 bg-[#f7f7f7] border border-gray-200 flex items-center justify-center shrink-0">
                <Shield className="h-5 w-5 text-black stroke-[1.5]" />
              </div>
              <div>
                <p className="text-sm font-black text-black">Vérifier mon identité</p>
                <p className="text-xs text-gray-500 mt-1">Débloquez toutes les fonctionnalités</p>
              </div>
            </AdminWidgetBody>
          </AdminWidget>
        </Link>
      )}
    </div>
  )
}

export function DashboardPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute>
        <DashboardContent />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
