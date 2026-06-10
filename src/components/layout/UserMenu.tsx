import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, LogOut, LayoutDashboard, Shield } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/hooks'
import { cn } from '@/lib/utils'

export function UserMenu() {
  const navigate = useNavigate()
  const { isAuthenticated, isAdmin, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const handleSignOut = async () => {
    try {
      await signOut()
      setOpen(false)
      toast.success('Déconnexion réussie')
      navigate('/')
    } catch {
      toast.error('Impossible de se déconnecter')
    }
  }

  if (!isAuthenticated) {
    return (
      <Link
        to="/auth/login"
        className="p-2 text-white hover:opacity-80 transition-opacity"
        title="Connexion"
      >
        <User className="h-[22px] w-[22px] stroke-[1.5]" />
      </Link>
    )
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="p-2 text-white hover:opacity-80 transition-opacity"
        title="Mon compte"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <User className="h-[22px] w-[22px] stroke-[1.5]" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-52 bg-white border border-gray-200 shadow-lg rounded-sm py-1 z-[60]"
        >
          <Link
            to="/dashboard"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-gray-800 hover:bg-gray-50"
          >
            <LayoutDashboard className="h-4 w-4" />
            Mon compte
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-gray-800 hover:bg-gray-50"
            >
              <Shield className="h-4 w-4" />
              Administration
            </Link>
          )}

          <div className="my-1 border-t border-gray-100" />

          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            className={cn(
              'flex w-full items-center gap-2.5 px-4 py-2.5 text-xs text-red-600 hover:bg-red-50'
            )}
          >
            <LogOut className="h-4 w-4" />
            Se déconnecter
          </button>
        </div>
      )}
    </div>
  )
}
