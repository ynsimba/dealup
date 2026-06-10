import { Link, useLocation } from 'react-router-dom'
import { Home, Search, PlusCircle, MessageCircle, User } from 'lucide-react'
import { AppHeader } from '@/components/layout/AppHeader'
import { useAuth } from '@/hooks'
import { cn } from '@/lib/utils'

function isAccountNavActive(pathname: string, to: string) {
  if (to === '/dashboard') return pathname === '/dashboard'
  return pathname === to || pathname.startsWith(`${to}/`)
}

export function Header() {
  return <AppHeader />
}

export function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-[1400px] mx-auto px-4 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-[11px] md:text-xs text-gray-600">
          <div>
            <p className="font-black text-black text-sm tracking-widest mb-3">DEALUP</p>
            <p>Marketplace sécurisée avec vérification KYC.</p>
          </div>
          <div>
            <p className="font-bold text-black mb-2">Acheter</p>
            <ul className="space-y-1">
              <li><Link to="/search" className="hover:underline">Toutes les annonces</Link></li>
              <li><Link to="/search?sort=newest" className="hover:underline">Nouveautés</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-black mb-2">Vendre</p>
            <ul className="space-y-1">
              <li><Link to="/listings/new" className="hover:underline">Publier</Link></li>
              <li><Link to="/dashboard/kyc" className="hover:underline">Vérification</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-bold text-black mb-2">Aide</p>
            <ul className="space-y-1">
              <li><Link to="/messages" className="hover:underline">Contact</Link></li>
              <li><Link to="/dashboard" className="hover:underline">Mon compte</Link></li>
              <li><Link to="/terms" className="hover:underline">Conditions</Link></li>
              <li><Link to="/privacy" className="hover:underline">Confidentialité</Link></li>
            </ul>
          </div>
        </div>
        <p className="text-center text-[10px] text-gray-400 mt-6">
          © {new Date().getFullYear()} DEALUP
        </p>
      </div>
    </footer>
  )
}

export function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f7f7f7] text-black">
      <AppHeader />
      <main className="flex-1 pb-20 md:pb-0">{children}</main>
      <Footer />
    </div>
  )
}

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const { isAdmin } = useAuth()
  const dashboardLinks = [
    { to: '/dashboard', label: 'Tableau de bord' },
    { to: '/dashboard/profile', label: 'Profil' },
    { to: '/dashboard/listings', label: 'Mes annonces' },
    { to: '/listings/new', label: 'Publier' },
    { to: '/dashboard/favorites', label: 'Favoris' },
    { to: '/messages', label: 'Messages' },
    { to: '/notifications', label: 'Notifications' },
    { to: '/dashboard/kyc', label: 'Vérification' },
    { to: '/dashboard/password', label: 'Mot de passe' },
    ...(isAdmin ? [{ to: '/admin', label: 'Administration' }] : []),
  ]

  return (
    <MainLayout>
      <div className="max-w-[1400px] mx-auto px-2 md:px-4 py-6">
        <div className="mb-5 px-0.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">DEALUP</p>
          <h1 className="text-xl md:text-2xl font-black text-black tracking-tight">Mon compte</h1>
          <p className="text-gray-500 text-xs mt-1">Gérez vos annonces, favoris et messages</p>
        </div>

        <nav className="mb-6 overflow-x-auto border-b border-gray-200">
          <div className="flex justify-center gap-0 min-w-max mx-auto">
            {dashboardLinks.map(({ to, label }) => {
              const active = isAccountNavActive(location.pathname, to)
              return (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    'px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap transition-colors border-b-2 -mb-px',
                    active
                      ? 'border-black text-black bg-white'
                      : 'border-transparent text-gray-500 hover:text-black hover:border-gray-300'
                  )}
                >
                  {label}
                </Link>
              )
            })}
          </div>
        </nav>

        <div className="text-black">{children}</div>
      </div>
    </MainLayout>
  )
}

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const adminLinks = [
    { to: '/admin', label: 'Vue d\'ensemble' },
    { to: '/admin/users', label: 'Utilisateurs' },
    { to: '/admin/kyc', label: 'KYC' },
    { to: '/admin/listings', label: 'Annonces' },
    { to: '/admin/flash-sales', label: 'Ventes flash' },
    { to: '/admin/promo-sections', label: 'Super Deals / Trends' },
    { to: '/admin/sponsored', label: 'Sponsorisées' },
    { to: '/admin/reports', label: 'Signalements' },
  ]

  return (
    <MainLayout>
      <div className="max-w-[1400px] mx-auto px-2 md:px-4 py-6">
        <div className="mb-5 px-0.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-400">DEALUP</p>
          <h1 className="text-xl md:text-2xl font-black text-black tracking-tight">Administration</h1>
          <p className="text-gray-500 text-xs mt-1">Panneau de modération</p>
        </div>

        <nav className="mb-6 overflow-x-auto border-b border-gray-200">
          <div className="flex justify-center gap-0 min-w-max mx-auto">
            {adminLinks.map(({ to, label }) => {
              const active = location.pathname === to
              return (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    'px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide whitespace-nowrap transition-colors border-b-2 -mb-px',
                    active
                      ? 'border-black text-black bg-white'
                      : 'border-transparent text-gray-500 hover:text-black hover:border-gray-300'
                  )}
                >
                  {label}
                </Link>
              )
            })}
          </div>
        </nav>

        <div className="text-black">{children}</div>
      </div>
    </MainLayout>
  )
}

/* Mobile bottom nav — style minimal */
export function MobileBottomNav() {
  const location = useLocation()
  const links = [
    { to: '/', icon: Home, label: 'Accueil' },
    { to: '/search', icon: Search, label: 'Shop' },
    { to: '/listings/new', icon: PlusCircle, label: 'Vendre' },
    { to: '/messages', icon: MessageCircle, label: 'Messages' },
    { to: '/dashboard', icon: User, label: 'Moi' },
  ]

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 md:hidden bg-white border-t border-gray-200 safe-area-pb">
      <div className="flex items-center justify-center h-14 gap-6 sm:gap-10 max-w-lg mx-auto px-4">
        {links.map(({ to, icon: Icon, label }) => (
          <Link
            key={to}
            to={to}
            className={cn(
              'flex flex-col items-center gap-0.5 px-2 py-1',
              location.pathname === to ? 'text-black' : 'text-gray-400'
            )}
          >
            <Icon className="h-5 w-5 stroke-[1.5]" />
            <span className="text-[9px] font-medium">{label}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}
