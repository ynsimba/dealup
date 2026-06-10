import { Link } from 'react-router-dom'
import { ShieldCheck, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui'
import { useAuth } from '@/hooks'

export function KycBanner() {
  const { isAuthenticated, isVerified, profile, isLoading } = useAuth()

  if (!isAuthenticated || isVerified || isLoading) return null
  // Profil pas encore chargé après rechargement
  if (!profile) return null

  const status = profile.verification_status

  if (status === 'pending') {
    return (
      <div className="bg-amber-50 border border-amber-200 px-4 py-3 flex items-center gap-3 text-sm">
        <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0" />
        <div className="flex-1">
          <p className="font-medium text-amber-900">Vérification en cours</p>
          <p className="text-xs text-amber-700">Délai estimé : 24-48h.</p>
        </div>
      </div>
    )
  }

  if (status === 'rejected') {
    return (
      <div className="bg-red-50 border border-red-200 px-4 py-3 flex items-center gap-3 text-sm">
        <ShieldCheck className="h-5 w-5 text-red-600 shrink-0" />
        <div className="flex-1">
          <p className="font-medium text-red-900">Vérification rejetée</p>
          <p className="text-xs text-red-700">{profile?.kyc_rejection_reason || 'Resoumettez vos documents.'}</p>
        </div>
        <Link to="/dashboard/kyc">
          <Button variant="danger" size="sm">Resoumettre</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="bg-black text-white px-4 py-3 flex items-center gap-3 text-sm">
      <ShieldCheck className="h-5 w-5 shrink-0" />
      <div className="flex-1">
        <p className="font-medium">Vérifiez votre identité</p>
        <p className="text-xs text-gray-300">Débloquez la publication et la messagerie.</p>
      </div>
      <Link to="/dashboard/kyc">
        <Button size="sm" className="bg-white text-black hover:bg-gray-100">
          Vérifier <ArrowRight className="h-3 w-3" />
        </Button>
      </Link>
    </div>
  )
}

export function VerifiedOnlyGate({ children, fallback }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const { isVerified, isLoading, isAuthenticated } = useAuth()

  if (isLoading) return null

  if (!isAuthenticated) return null

  if (!isVerified) {
    return fallback ? <>{fallback}</> : <KycBanner />
  }
  return <>{children}</>
}
