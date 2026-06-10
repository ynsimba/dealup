import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  EMPTY_PREFERENCES,
  createPreferencesUpdater,
  type VisitorPreferences,
} from '@/lib/recommendations'
import type { Listing } from '@/types'

interface VisitorPreferencesState {
  preferences: VisitorPreferences
  recordView: (listing: Listing) => void
  recordFavorite: (listing: Listing) => void
  recordCategory: (slug: string, categoryId?: string) => void
  recordSearch: (query: string) => void
  recordListingType: (type: 'sale' | 'rent') => void
  resetPreferences: () => void
}

export const useVisitorPreferencesStore = create<VisitorPreferencesState>()(
  persist(
    (set, get) => ({
      preferences: EMPTY_PREFERENCES,
      recordView: (listing) => {
        const updater = createPreferencesUpdater(get().preferences)
        set({ preferences: updater.recordView(listing) })
      },
      recordFavorite: (listing) => {
        const updater = createPreferencesUpdater(get().preferences)
        set({ preferences: updater.recordFavorite(listing) })
      },
      recordCategory: (slug, categoryId) => {
        const updater = createPreferencesUpdater(get().preferences)
        set({ preferences: updater.recordCategory(slug, categoryId) })
      },
      recordSearch: (query) => {
        const updater = createPreferencesUpdater(get().preferences)
        set({ preferences: updater.recordSearch(query) })
      },
      recordListingType: (type) => {
        const updater = createPreferencesUpdater(get().preferences)
        set({ preferences: updater.recordListingType(type) })
      },
      resetPreferences: () => set({ preferences: EMPTY_PREFERENCES }),
    }),
    { name: 'dealup-visitor-preferences' }
  )
)
