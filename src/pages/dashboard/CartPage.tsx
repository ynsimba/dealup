import { Link } from 'react-router-dom'
import { Trash2, ShoppingCart } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/Layout'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminEmptyState,
} from '@/components/admin/AdminWidgets'
import { useCart } from '@/hooks/useCart'
import { formatPrice } from '@/lib/utils'

function CartContent() {
  const { items, removeItem, clearCart, count } = useCart()

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
        <AdminPageHeader
          title="Mon panier"
          description={count > 0 ? `${count} article${count > 1 ? 's' : ''} enregistré${count > 1 ? 's' : ''}` : 'Vos annonces sélectionnées.'}
        />
        {count > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="shrink-0 h-9 px-4 border border-gray-200 text-xs font-bold uppercase tracking-wide hover:border-black transition-colors self-start"
          >
            Vider le panier
          </button>
        )}
      </div>

      {count === 0 ? (
        <AdminEmptyState>
          <ShoppingCart className="h-10 w-10 mx-auto text-gray-300 mb-4 stroke-[1.5]" />
          <p className="mb-4">Votre panier est vide.</p>
          <Link
            to="/search"
            className="inline-flex h-9 px-4 bg-black text-white text-xs font-bold uppercase tracking-wide items-center"
          >
            Parcourir les annonces
          </Link>
        </AdminEmptyState>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <AdminWidget key={item.listingId}>
              <AdminWidgetBody className="flex gap-4">
                <Link
                  to={`/listings/${item.listingId}`}
                  className="shrink-0 w-20 h-20 bg-[#f7f7f7] border border-gray-100 overflow-hidden"
                >
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">
                      —
                    </div>
                  )}
                </Link>
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/listings/${item.listingId}`}
                    className="text-sm font-black text-black line-clamp-2 hover:underline"
                  >
                    {item.title}
                  </Link>
                  <p className="text-sm font-black text-black mt-1">
                    {formatPrice(item.price, item.currency)}
                    {item.listing_type === 'rent' && (
                      <span className="text-xs font-normal text-gray-500">/mois</span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.listingId)}
                  className="shrink-0 p-2 text-gray-400 hover:text-red-600 transition-colors self-start"
                  aria-label="Retirer du panier"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </AdminWidgetBody>
            </AdminWidget>
          ))}
        </div>
      )}
    </div>
  )
}

export function CartPage() {
  return (
    <DashboardLayout>
      <CartContent />
    </DashboardLayout>
  )
}
