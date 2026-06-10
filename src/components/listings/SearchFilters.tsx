import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'
import { useCategories } from '@/hooks'
import type { ListingFilters } from '@/types'
import { cn } from '@/lib/utils'

interface SearchFiltersProps {
  filters: ListingFilters
  onChange: (filters: ListingFilters) => void
}

export function SearchFilters({ filters, onChange }: SearchFiltersProps) {
  const [showFilters, setShowFilters] = useState(false)
  const { data: categories } = useCategories()

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <div className="flex w-full bg-white border border-gray-200 overflow-hidden h-[36px]">
            <input
              type="text"
              placeholder="Rechercher..."
              value={filters.search || ''}
              onChange={(e) => onChange({ ...filters, search: e.target.value, page: 1 })}
              className="flex-1 px-3 text-sm outline-none min-w-0"
            />
            <button type="button" className="w-[40px] bg-black flex items-center justify-center shrink-0">
              <Search className="h-4 w-4 text-white" />
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            'w-[36px] h-[36px] border flex items-center justify-center shrink-0 transition-colors',
            showFilters ? 'bg-black text-white border-black' : 'bg-white border-gray-200 text-gray-600'
          )}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-3 bg-white border border-gray-200 text-xs">
          <FilterSelect
            label="Catégorie"
            value={filters.category_id || ''}
            onChange={(v) => onChange({ ...filters, category_id: v || undefined, page: 1 })}
            options={[
              { value: '', label: 'Toutes' },
              ...(categories?.map((c) => ({ value: c.id, label: c.name })) || []),
            ]}
          />
          <FilterSelect
            label="Type"
            value={filters.listing_type || ''}
            onChange={(v) => onChange({ ...filters, listing_type: (v || undefined) as ListingFilters['listing_type'], page: 1 })}
            options={[
              { value: '', label: 'Tous' },
              { value: 'sale', label: 'Vente' },
              { value: 'rent', label: 'Location' },
            ]}
          />
          <FilterSelect
            label="État"
            value={filters.condition || ''}
            onChange={(v) => onChange({ ...filters, condition: (v || undefined) as ListingFilters['condition'], page: 1 })}
            options={[
              { value: '', label: 'Tous' },
              { value: 'new', label: 'Neuf' },
              { value: 'very_good', label: 'Très bon' },
              { value: 'good', label: 'Bon' },
              { value: 'used', label: 'Usagé' },
            ]}
          />
          <FilterSelect
            label="Trier"
            value={filters.sort_by || 'newest'}
            onChange={(v) => onChange({ ...filters, sort_by: v as ListingFilters['sort_by'], page: 1 })}
            options={[
              { value: 'newest', label: 'Plus récent' },
              { value: 'popular', label: 'Populaire' },
              { value: 'price_asc', label: 'Prix ↑' },
              { value: 'price_desc', label: 'Prix ↓' },
            ]}
          />
          <FilterInput label="Prix min" type="number" value={filters.min_price || ''} onChange={(v) => onChange({ ...filters, min_price: v ? Number(v) : undefined, page: 1 })} />
          <FilterInput label="Prix max" type="number" value={filters.max_price || ''} onChange={(v) => onChange({ ...filters, max_price: v ? Number(v) : undefined, page: 1 })} />
          <FilterInput label="Ville" value={filters.city || ''} onChange={(v) => onChange({ ...filters, city: v || undefined, page: 1 })} />
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => onChange({ sort_by: 'newest', page: 1 })}
              className="w-full h-[32px] text-xs border border-gray-300 flex items-center justify-center gap-1 hover:border-black"
            >
              <X className="h-3 w-3" /> Réinitialiser
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function FilterSelect({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void
  options: { value: string; label: string }[]
}) {
  return (
    <div>
      <label className="block text-[10px] text-gray-500 mb-0.5">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-[32px] px-2 border border-gray-200 text-xs bg-white outline-none focus:border-black"
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

function FilterInput({ label, value, onChange, type = 'text' }: {
  label: string; value: string | number; onChange: (v: string) => void; type?: string
}) {
  return (
    <div>
      <label className="block text-[10px] text-gray-500 mb-0.5">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full h-[32px] px-2 border border-gray-200 text-xs outline-none focus:border-black"
      />
    </div>
  )
}
