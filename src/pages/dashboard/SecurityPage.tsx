import { useState } from 'react'
import { toast } from 'sonner'
import { Shield, Download, Trash2, Bell, Smartphone } from 'lucide-react'
import { DashboardLayout } from '@/components/layout/Layout'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Button, Input } from '@/components/ui'
import {
  AdminWidget,
  AdminWidgetBody,
  AdminPageHeader,
  AdminLoadingState,
} from '@/components/admin/AdminWidgets'
import {
  useExportUserData,
  useDeleteAccount,
  useMfaFactors,
  pushService,
  mfaService,
} from '@/hooks'
import { useAuth } from '@/hooks/useAuth'
import { authService } from '@/services/auth.service'
import { useNavigate } from 'react-router-dom'

function SecurityContent() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: factors, isLoading, refetch } = useMfaFactors()
  const { mutate: exportData, isPending: exporting } = useExportUserData()
  const { mutate: deleteAccount, isPending: deleting } = useDeleteAccount()

  const [totpSecret, setTotpSecret] = useState<string | null>(null)
  const [factorId, setFactorId] = useState<string | null>(null)
  const [verifyCode, setVerifyCode] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [pushEnabled, setPushEnabled] = useState(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted'
  )

  const verifiedFactors = factors?.totp?.filter((f) => f.status === 'verified') ?? []
  const has2fa = verifiedFactors.length > 0

  const handleEnroll2fa = async () => {
    try {
      const data = await mfaService.enrollTotp()
      setTotpSecret(data.totp?.uri ?? data.totp?.secret ?? null)
      setFactorId(data.id)
      toast.info('Scannez le QR code avec votre application d\'authentification')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '2FA indisponible')
    }
  }

  const handleVerify2fa = async () => {
    if (!factorId || !verifyCode.trim()) return
    try {
      const challenge = await mfaService.challenge(factorId)
      await mfaService.verify(factorId, challenge.id, verifyCode.trim())
      toast.success('2FA activée')
      setTotpSecret(null)
      setFactorId(null)
      setVerifyCode('')
      void refetch()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Code invalide')
    }
  }

  const handleDisable2fa = async (id: string) => {
    if (!window.confirm('Désactiver la double authentification ?')) return
    try {
      await mfaService.unenroll(id)
      toast.success('2FA désactivée')
      void refetch()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur')
    }
  }

  const handleExport = () => {
    exportData(undefined, {
      onSuccess: (data) => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `dealup-export-${new Date().toISOString().slice(0, 10)}.json`
        a.click()
        URL.revokeObjectURL(url)
        toast.success('Export téléchargé')
      },
      onError: (err) => toast.error(err instanceof Error ? err.message : 'Export impossible'),
    })
  }

  const handleDelete = () => {
    deleteAccount(deleteConfirm, {
      onSuccess: async () => {
        toast.success('Compte supprimé')
        await authService.signOut()
        navigate('/')
      },
      onError: (err) => toast.error(err instanceof Error ? err.message : 'Suppression impossible'),
    })
  }

  const handleEnablePush = async () => {
    if (!user) return
    try {
      const granted = await pushService.requestPermission()
      if (!granted) {
        toast.error('Permission refusée')
        return
      }
      if (import.meta.env.VITE_VAPID_PUBLIC_KEY) {
        await pushService.subscribe(user.id)
      }
      setPushEnabled(true)
      toast.success('Notifications push activées')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Push indisponible')
    }
  }

  const handleDisablePush = async () => {
    if (!user) return
    try {
      await pushService.unsubscribe(user.id)
      setPushEnabled(false)
      toast.success('Notifications push désactivées')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur')
    }
  }

  if (isLoading) return <AdminLoadingState />

  return (
    <div className="space-y-4">
      <AdminPageHeader
        title="Sécurité & confidentialité"
        description="2FA, notifications push, export RGPD et suppression de compte."
      />

      <AdminWidget>
        <AdminWidgetBody className="space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            <h2 className="text-sm font-black text-black">Double authentification (2FA)</h2>
          </div>
          {has2fa ? (
            <div className="space-y-2">
              <p className="text-xs text-green-700 bg-green-50 border border-green-200 px-3 py-2">
                2FA active — votre compte est protégé.
              </p>
              {verifiedFactors.map((factor) => (
                <Button
                  key={factor.id}
                  variant="outline"
                  onClick={() => handleDisable2fa(factor.id)}
                >
                  Désactiver {factor.friendly_name || 'TOTP'}
                </Button>
              ))}
            </div>
          ) : totpSecret && factorId ? (
            <div className="space-y-3">
              <p className="text-xs text-gray-600 break-all">{totpSecret}</p>
              <Input
                label="Code à 6 chiffres"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="123456"
              />
              <Button onClick={handleVerify2fa}>Confirmer l&apos;activation</Button>
            </div>
          ) : (
            <Button onClick={handleEnroll2fa}>Activer la 2FA (TOTP)</Button>
          )}
        </AdminWidgetBody>
      </AdminWidget>

      <AdminWidget>
        <AdminWidgetBody className="space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            <h2 className="text-sm font-black text-black">Notifications push</h2>
          </div>
          <p className="text-xs text-gray-500">
            Recevez des alertes même lorsque DEALUP n&apos;est pas ouvert.
            {!import.meta.env.VITE_VAPID_PUBLIC_KEY && (
              ' Configurez VITE_VAPID_PUBLIC_KEY pour le push complet.'
            )}
          </p>
          {pushEnabled ? (
            <Button variant="outline" onClick={handleDisablePush}>
              <Smartphone className="h-4 w-4" />
              Désactiver les push
            </Button>
          ) : (
            <Button onClick={handleEnablePush} disabled={!pushService.isSupported()}>
              Activer les notifications push
            </Button>
          )}
        </AdminWidgetBody>
      </AdminWidget>

      <AdminWidget>
        <AdminWidgetBody className="space-y-4">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4" />
            <h2 className="text-sm font-black text-black">Export de données (RGPD)</h2>
          </div>
          <p className="text-xs text-gray-500">
            Téléchargez une copie de vos données personnelles au format JSON.
          </p>
          <Button variant="outline" onClick={handleExport} disabled={exporting}>
            {exporting ? 'Export...' : 'Télécharger mes données'}
          </Button>
        </AdminWidgetBody>
      </AdminWidget>

      <AdminWidget>
        <AdminWidgetBody className="space-y-4">
          <div className="flex items-center gap-2 text-red-600">
            <Trash2 className="h-4 w-4" />
            <h2 className="text-sm font-black">Supprimer mon compte</h2>
          </div>
          <p className="text-xs text-gray-500">
            Action irréversible. Saisissez <strong>SUPPRIMER MON COMPTE</strong> pour confirmer.
          </p>
          <Input
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder="SUPPRIMER MON COMPTE"
          />
          <Button
            variant="outline"
            className="border-red-300 text-red-600 hover:border-red-600"
            onClick={handleDelete}
            disabled={deleting || deleteConfirm !== 'SUPPRIMER MON COMPTE'}
          >
            {deleting ? 'Suppression...' : 'Supprimer définitivement'}
          </Button>
        </AdminWidgetBody>
      </AdminWidget>
    </div>
  )
}

export function SecurityPage() {
  return (
    <DashboardLayout>
      <ProtectedRoute>
        <SecurityContent />
      </ProtectedRoute>
    </DashboardLayout>
  )
}
