import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { AdminLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminBadge,
  AdminEmptyState,
  AdminLoadingState,
  adminInputClass,
} from '@/components/admin/AdminWidgets'
import { Avatar } from '@/components/ui'
import { adminService } from '@/services'
import { formatDate, cn } from '@/lib/utils'
import { VERIFICATION_LABELS } from '@/lib/utils'

function statusVariant(status: string): 'default' | 'warning' | 'success' | 'danger' | 'muted' {
  switch (status) {
    case 'verified':
      return 'success'
    case 'pending':
      return 'warning'
    case 'rejected':
    case 'suspended':
      return 'danger'
    default:
      return 'muted'
  }
}

function AdminUsersContent() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users', query],
    queryFn: () => adminService.getUsers(query),
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setQuery(search.trim())
  }

  return (
    <div>
      <AdminPageHeader
        title="Utilisateurs"
        description="Consultez les fiches utilisateurs, documents KYC et actions de modération."
      />

      <form onSubmit={handleSearch} className="mb-4 flex gap-2">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par nom, email ou téléphone..."
          className={cn(adminInputClass, 'flex-1')}
        />
        <button
          type="submit"
          className="h-9 px-4 bg-black text-white text-xs font-bold uppercase tracking-wide flex items-center gap-2"
        >
          <Search className="h-3.5 w-3.5" />
          Chercher
        </button>
      </form>

      {isLoading ? (
        <AdminLoadingState />
      ) : users?.length === 0 ? (
        <AdminEmptyState>Aucun utilisateur trouvé.</AdminEmptyState>
      ) : (
        <div className="space-y-2">
          {users?.map((user) => (
            <AdminWidget key={user.id}>
              <AdminWidgetBody className="py-3">
                <Link to={`/admin/users/${user.id}`} className="flex items-center gap-3 group">
                  <Avatar name={user.full_name ?? undefined} src={user.avatar_url} />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-black group-hover:underline">
                        {user.full_name || 'Sans nom'}
                      </p>
                      <AdminBadge variant={statusVariant(user.verification_status)}>
                        {VERIFICATION_LABELS[user.verification_status] ?? user.verification_status}
                      </AdminBadge>
                      {(user.role === 'admin' || user.role === 'moderator') && (
                        <AdminBadge variant="default">{user.role}</AdminBadge>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate">{user.email}</p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {[user.phone, user.city].filter(Boolean).join(' · ')}
                      {user.created_at && ` · Inscrit le ${formatDate(user.created_at)}`}
                    </p>
                  </div>
                </Link>
              </AdminWidgetBody>
            </AdminWidget>
          ))}
        </div>
      )}
    </div>
  )
}

export function AdminUsersPage() {
  return (
    <ProtectedRoute requireAdmin>
      <AdminLayout>
        <AdminUsersContent />
      </AdminLayout>
    </ProtectedRoute>
  )
}
