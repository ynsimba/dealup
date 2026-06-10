import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { ListingCard } from '@/components/listings/ListingCard'
import {
  AdminPageHeader,
  AdminEmptyState,
  AdminLoadingState,
} from '@/components/admin/AdminWidgets'
import { useFavorites } from '@/hooks'

function FavoritesContent() {
  const { data: favorites, isLoading } = useFavorites()

  return (
    <div>
      <AdminPageHeader
        title="Mes favoris"
        description="Annonces que vous avez enregistrées."
      />

      {isLoading ? (
        <AdminLoadingState />
      ) : favorites && favorites.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-3">
          {favorites.map((fav) => fav.listing && (
            <ListingCard key={fav.id} listing={fav.listing} isFavorited />
          ))}
        </div>
      ) : (
        <AdminEmptyState>Aucun favori pour le moment.</AdminEmptyState>
      )}
    </div>
  )
}

export function FavoritesPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute>
        <FavoritesContent />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
