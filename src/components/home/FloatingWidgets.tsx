import { useState, useEffect } from 'react'
import { ArrowUp, Percent } from 'lucide-react'
import { Link } from 'react-router-dom'

export function FloatingWidgets() {
  const [showTop, setShowTop] = useState(false)

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' })

  return (
    <>
      {/* Onglet promotionnel latéral */}
      <Link
        to="/auth/register"
        className="fixed right-0 top-1/2 -translate-y-1/2 z-40 hidden lg:flex items-center justify-center w-8 h-32 bg-black text-white hover:w-9 transition-all"
        style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}
      >
        <span className="text-[10px] font-bold tracking-widest rotate-180 whitespace-nowrap">
          -20% OFF
        </span>
      </Link>

      {/* Bottom right floating buttons — à gauche de l'icône chat */}
      <div className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:bottom-6 right-[calc(4.25rem+env(safe-area-inset-right,0px))] md:right-[5.5rem] z-40 flex flex-col gap-2">
        <Link
          to="/search?flash=1"
          className="w-10 h-10 bg-white shadow-lg border border-gray-200 rounded-sm flex items-center justify-center hover:shadow-xl transition-shadow"
          title="Ventes flash"
        >
          <Percent className="h-5 w-5 text-red-600" />
        </Link>

        {showTop && (
          <button
            type="button"
            onClick={scrollTop}
            className="w-10 h-10 bg-white shadow-lg border border-gray-200 rounded-sm flex items-center justify-center hover:shadow-xl transition-all animate-in fade-in"
            title="Retour en haut"
          >
            <ArrowUp className="h-5 w-5 text-gray-700" />
          </button>
        )}
      </div>
    </>
  )
}
