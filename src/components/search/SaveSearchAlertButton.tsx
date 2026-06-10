import { useState } from 'react'
import { Bell } from 'lucide-react'
import { toast } from 'sonner'
import { useCreateSearchAlert, useAuth } from '@/hooks'
import type { ListingFilters } from '@/types'

interface SaveSearchAlertButtonProps {
  filters: ListingFilters
}

export function SaveSearchAlertButton({ filters }: SaveSearchAlertButtonProps) {
  const { isAuthenticated } = useAuth()
  const { mutate: createAlert, isPending } = useCreateSearchAlert()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')

  if (!isAuthenticated) return null

  const handleSave = () => {
    const alertName = name.trim() || filters.search?.trim() || 'Ma recherche'
    const payload = {
      search: filters.search,
      category_id: filters.category_id,
      listing_type: filters.listing_type,
      condition: filters.condition,
      min_price: filters.min_price,
      max_price: filters.max_price,
      city: filters.city,
    }

    createAlert(
      { name: alertName, filters: payload },
      {
        onSuccess: () => {
          toast.success('Alerte enregistrée')
          setOpen(false)
          setName('')
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : 'Erreur'),
      }
    )
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 h-8 px-3 text-[10px] font-bold uppercase tracking-wide border border-gray-200 hover:border-black transition-colors"
      >
        <Bell className="h-3.5 w-3.5" />
        Créer une alerte
      </button>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2 p-3 border border-gray-200 bg-white">
      <input
        type="text"
        placeholder="Nom de l'alerte"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="flex-1 min-w-[160px] h-8 px-2 text-xs border border-gray-200 outline-none focus:border-black"
      />
      <button
        type="button"
        onClick={handleSave}
        disabled={isPending}
        className="h-8 px-3 bg-black text-white text-[10px] font-bold uppercase tracking-wide disabled:opacity-50"
      >
        {isPending ? '...' : 'Enregistrer'}
      </button>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="h-8 px-3 border border-gray-200 text-[10px] font-bold uppercase tracking-wide"
      >
        Annuler
      </button>
    </div>
  )
}
