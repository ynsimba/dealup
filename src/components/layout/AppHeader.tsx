import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Search, Heart, ChevronDown } from 'lucide-react'
import { UserMenu } from '@/components/layout/UserMenu'
import { useFavorites } from '@/hooks'
import { SUB_NAV_LINKS } from '@/lib/navigation'
import { cn } from '@/lib/utils'
import { useVisitorPreferencesStore } from '@/store/visitor-preferences'

export function AppHeader() {
  const navigate = useNavigate()
  const location = useLocation()
  const { data: favorites } = useFavorites()
  const [searchQuery, setSearchQuery] = useState('')
  const recordSearch = useVisitorPreferencesStore((s) => s.recordSearch)

  const favCount = favorites?.length || 0

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      recordSearch(searchQuery.trim())
      navigate(`/search?search=${encodeURIComponent(searchQuery.trim())}`)
    } else {
      navigate('/search')
    }
  }

  return (
    <header className="sticky top-0 z-50 bg-black">
      <div className="relative max-w-[1400px] mx-auto px-3 md:px-6 h-[52px] flex items-center justify-between">
        <div className="min-w-[88px] sm:min-w-[120px] shrink-0 z-10">
          <Link to="/">
            <span className="text-white font-black text-xl md:text-2xl tracking-[0.15em] select-none">
              DEALUP
            </span>
          </Link>
        </div>

        <form
          onSubmit={handleSearch}
          className="absolute left-1/2 top-1/2 z-0 hidden w-[min(42rem,calc(100%-11rem))] -translate-x-1/2 -translate-y-1/2 sm:block md:w-[min(42rem,calc(100%-14rem))]"
        >
          <div className="flex w-full bg-white rounded-sm overflow-hidden h-[36px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher des produits..."
              className="flex-1 px-3 text-sm text-gray-800 placeholder:text-gray-400 outline-none bg-white min-w-0"
            />
            <button
              type="submit"
              className="w-[44px] bg-black flex items-center justify-center hover:bg-gray-900 transition-colors shrink-0"
            >
              <Search className="h-[18px] w-[18px] text-white stroke-[2.5]" />
            </button>
          </div>
        </form>

        <div className="flex items-center justify-end gap-1 md:gap-3 min-w-[88px] sm:min-w-[120px] shrink-0 z-10">
          <UserMenu />

          <Link
            to="/dashboard/favorites"
            className="p-2 text-white hover:opacity-80 transition-opacity relative"
            title="Favoris"
          >
            <Heart className="h-[22px] w-[22px] stroke-[1.5]" />
            {favCount > 0 && (
              <span className="absolute top-0.5 right-0 text-[10px] text-white font-medium">{favCount}</span>
            )}
          </Link>
        </div>
      </div>

      <form onSubmit={handleSearch} className="sm:hidden px-3 pb-2 flex justify-center">
        <div className="flex w-full max-w-2xl bg-white rounded-sm overflow-hidden h-[36px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher..."
            className="flex-1 px-3 text-sm text-gray-800 placeholder:text-gray-400 outline-none"
          />
          <button type="submit" className="w-[44px] bg-black flex items-center justify-center">
            <Search className="h-[18px] w-[18px] text-white stroke-[2.5]" />
          </button>
        </div>
      </form>

      <div className="relative border-t border-white/10">
        <div className="max-w-[1400px] mx-auto overflow-x-auto scrollbar-hide px-3 md:px-6 h-[36px]">
          <div className="flex items-center justify-center gap-0 min-w-max mx-auto h-full">
            {SUB_NAV_LINKS.map(({ label, to, hasChevron }) => (
              <Link
                key={label}
                to={to}
                className={cn(
                  'flex items-center gap-0.5 px-3 py-1 text-white text-[11px] md:text-xs whitespace-nowrap hover:opacity-80 transition-opacity shrink-0',
                  location.pathname + location.search === to && 'font-semibold underline underline-offset-4'
                )}
              >
                {label}
                {hasChevron && <ChevronDown className="h-3 w-3 ml-0.5" />}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </header>
  )
}
