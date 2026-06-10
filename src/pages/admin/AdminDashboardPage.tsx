import { useQuery } from '@tanstack/react-query'
import { AdminLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { AdminStatCard } from '@/components/admin/AdminWidgets'
import { adminService } from '@/services'
import { Users, Package, Shield, MessageCircle, AlertTriangle } from 'lucide-react'

function AdminOverview() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: adminService.getStats,
  })

  const statCards = [
    { label: 'Utilisateurs', value: stats?.total_users, icon: Users },
    { label: 'Vérifiés', value: stats?.verified_users, icon: Shield },
    { label: 'KYC en attente', value: stats?.pending_kyc, icon: Shield },
    { label: 'Annonces', value: stats?.total_listings, icon: Package },
    { label: 'Modération', value: stats?.pending_listings, icon: Package },
    { label: 'Conversations', value: stats?.total_conversations, icon: MessageCircle },
    { label: 'Signalements', value: stats?.pending_reports, icon: AlertTriangle },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
      {statCards.map(({ label, value, icon }) => (
        <AdminStatCard
          key={label}
          label={label}
          value={value}
          icon={icon}
          isLoading={isLoading}
        />
      ))}
    </div>
  )
}

export function AdminDashboardPage() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <AdminOverview />
      </AdminLayout>
    </ProtectedRoute>
  )
}
