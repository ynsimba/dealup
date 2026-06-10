import { useCallback, useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { toast } from 'sonner'
import { useRegisterSW } from 'virtual:pwa-register/react'

const INSTALL_DISMISS_KEY = 'dealup-pwa-install-dismissed'

function isStandaloneMode(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    Boolean(window.navigator.standalone)
  )
}

export function PwaManager() {
  const { needRefresh, offlineReady, updateServiceWorker } = useRegisterSW({
    immediate: true,
  })

  const [showInstallBanner, setShowInstallBanner] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalling, setIsInstalling] = useState(false)

  useEffect(() => {
    if (!needRefresh[0]) return

    toast('Mise à jour DEALUP disponible', {
      id: 'pwa-update',
      duration: Infinity,
      action: {
        label: 'Mettre à jour',
        onClick: () => {
          void updateServiceWorker(true)
        },
      },
      cancel: {
        label: 'Plus tard',
        onClick: () => needRefresh[1](false),
      },
    })
  }, [needRefresh, updateServiceWorker])

  useEffect(() => {
    if (!offlineReady[0]) return
    toast.success('DEALUP est prêt à fonctionner hors ligne', { id: 'pwa-offline-ready' })
    offlineReady[1](false)
  }, [offlineReady])

  useEffect(() => {
    if (isStandaloneMode()) return

    const dismissed = localStorage.getItem(INSTALL_DISMISS_KEY)
    if (dismissed) return

    const onInstallPrompt = (event: BeforeInstallPromptEvent) => {
      event.preventDefault()
      setInstallPrompt(event)
      setShowInstallBanner(true)
    }

    window.addEventListener('beforeinstallprompt', onInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onInstallPrompt)
  }, [])

  const dismissInstallBanner = useCallback(() => {
    setShowInstallBanner(false)
    localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now()))
  }, [])

  const handleInstall = useCallback(async () => {
    if (!installPrompt) return
    setIsInstalling(true)
    try {
      await installPrompt.prompt()
      const { outcome } = await installPrompt.userChoice
      if (outcome === 'accepted') {
        toast.success('DEALUP installé sur votre appareil')
        setShowInstallBanner(false)
      } else {
        dismissInstallBanner()
      }
    } finally {
      setInstallPrompt(null)
      setIsInstalling(false)
    }
  }, [dismissInstallBanner, installPrompt])

  if (!showInstallBanner || isStandaloneMode()) return null

  return (
    <div
      className="fixed bottom-20 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-sm z-[60] bg-white border border-gray-200 shadow-lg p-4"
      role="dialog"
      aria-label="Installer DEALUP"
    >
      <div className="flex items-start gap-3">
        <div className="shrink-0 w-10 h-10 bg-[#6366f1] flex items-center justify-center">
          <Download className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-black">Installer DEALUP</p>
          <p className="text-xs text-gray-500 mt-0.5">
            Accédez rapidement à la marketplace depuis votre écran d&apos;accueil.
          </p>
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={() => void handleInstall()}
              disabled={isInstalling}
              className="flex-1 h-9 bg-black text-white text-xs font-bold hover:bg-gray-800 disabled:opacity-50"
            >
              {isInstalling ? 'Installation…' : 'Installer'}
            </button>
            <button
              type="button"
              onClick={dismissInstallBanner}
              className="h-9 px-3 border border-gray-200 text-xs text-gray-600 hover:border-black"
            >
              Plus tard
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={dismissInstallBanner}
          className="shrink-0 p-1 text-gray-400 hover:text-black"
          aria-label="Fermer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
