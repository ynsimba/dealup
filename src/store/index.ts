import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Profile } from '@/types'
import type { Session } from '@supabase/supabase-js'

interface AuthState {
  session: Session | null
  profile: Profile | null
  isLoading: boolean
  setSession: (session: Session | null) => void
  setProfile: (profile: Profile | null) => void
  setLoading: (loading: boolean) => void
  reset: () => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  session: null,
  profile: null,
  isLoading: true,
  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  setLoading: (isLoading) => set({ isLoading }),
  reset: () => set({ session: null, profile: null, isLoading: false }),
}))

interface ThemeState {
  theme: 'light' | 'dark'
  toggleTheme: () => void
  setTheme: (theme: 'light' | 'dark') => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark'
        document.documentElement.classList.toggle('dark', next === 'dark')
        set({ theme: next })
      },
      setTheme: (theme) => {
        document.documentElement.classList.toggle('dark', theme === 'dark')
        set({ theme })
      },
    }),
    { name: 'dealup-theme' }
  )
)

interface UIState {
  sidebarOpen: boolean
  mobileMenuOpen: boolean
  setSidebarOpen: (open: boolean) => void
  setMobileMenuOpen: (open: boolean) => void
  toggleMobileMenu: () => void
}

export const useUIStore = create<UIState>()((set) => ({
  sidebarOpen: true,
  mobileMenuOpen: false,
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
  toggleMobileMenu: () => set((s) => ({ mobileMenuOpen: !s.mobileMenuOpen })),
}))

interface MessageState {
  activeConversationId: string | null
  chatOpen: boolean
  chatView: 'list' | 'thread'
  unreadCount: number
  setActiveConversation: (id: string | null) => void
  openChat: (conversationId?: string) => void
  closeChat: () => void
  toggleChat: () => void
  backToList: () => void
  setUnreadCount: (count: number) => void
  incrementUnread: () => void
}

export const useMessageStore = create<MessageState>()((set) => ({
  activeConversationId: null,
  chatOpen: false,
  chatView: 'list',
  unreadCount: 0,
  setActiveConversation: (activeConversationId) => set({ activeConversationId }),
  openChat: (conversationId) =>
    set({
      chatOpen: true,
      chatView: conversationId ? 'thread' : 'list',
      activeConversationId: conversationId ?? null,
    }),
  closeChat: () => set({ chatOpen: false, chatView: 'list' }),
  toggleChat: () =>
    set((s) => ({
      chatOpen: !s.chatOpen,
      chatView: s.chatOpen ? s.chatView : s.activeConversationId ? 'thread' : 'list',
    })),
  backToList: () => set({ chatView: 'list', activeConversationId: null }),
  setUnreadCount: (unreadCount) => set({ unreadCount }),
  incrementUnread: () => set((s) => ({ unreadCount: s.unreadCount + 1 })),
}))

export interface CartItem {
  listingId: string
  title: string
  price: number
  currency: string
  listing_type: 'sale' | 'rent'
  imageUrl: string | null
  addedAt: string
}

interface CartState {
  items: CartItem[]
  addItem: (item: Omit<CartItem, 'addedAt'>) => void
  removeItem: (listingId: string) => void
  clearCart: () => void
  isInCart: (listingId: string) => boolean
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          if (state.items.some((i) => i.listingId === item.listingId)) {
            return state
          }
          return {
            items: [...state.items, { ...item, addedAt: new Date().toISOString() }],
          }
        }),
      removeItem: (listingId) =>
        set((state) => ({
          items: state.items.filter((i) => i.listingId !== listingId),
        })),
      clearCart: () => set({ items: [] }),
      isInCart: (listingId) => get().items.some((i) => i.listingId === listingId),
    }),
    { name: 'dealup-cart' }
  )
)
