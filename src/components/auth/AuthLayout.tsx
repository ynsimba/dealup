import { Link } from 'react-router-dom'
import { AppHeader } from '@/components/layout/AppHeader'

interface AuthLayoutProps {
  children: React.ReactNode
  title: string
  subtitle?: string
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-[#f7f7f7] text-black flex flex-col">
      <AppHeader />

      <main className="flex-1 flex items-start justify-center px-4 py-8 md:py-12">
        <div className="w-full max-w-[420px]">
          {/* En-tête formulaire */}
          <div className="text-center mb-6">
            <Link to="/" className="inline-block mb-4">
              <span className="text-black font-black text-2xl tracking-[0.15em]">DEALUP</span>
            </Link>
            <h1 className="text-lg md:text-xl font-bold text-black">{title}</h1>
            {subtitle && (
              <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
            )}
          </div>

          {/* Carte formulaire */}
          <div className="bg-white border border-gray-200 p-6 md:p-8">
            {children}
          </div>
        </div>
      </main>

      {/* Footer minimal */}
      <footer className="py-6 text-center border-t border-gray-200 bg-white">
        <p className="text-[10px] text-gray-400">
          © {new Date().getFullYear()} DEALUP · Marketplace sécurisée
        </p>
      </footer>
    </div>
  )
}
