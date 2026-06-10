import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useVisitorPreferencesStore } from '@/store/visitor-preferences'

export function BehaviorTracker() {
  const location = useLocation()
  const recordCategory = useVisitorPreferencesStore((s) => s.recordCategory)
  const recordSearch = useVisitorPreferencesStore((s) => s.recordSearch)
  const recordListingType = useVisitorPreferencesStore((s) => s.recordListingType)

  useEffect(() => {
    if (location.pathname !== '/search') return

    const params = new URLSearchParams(location.search)
    const category = params.get('category')
    const search = params.get('search')
    const type = params.get('type')

    if (category) recordCategory(category)
    if (search?.trim()) recordSearch(search)
    if (type === 'rent' || type === 'sale') recordListingType(type)
  }, [location.pathname, location.search, recordCategory, recordSearch, recordListingType])

  return null
}
