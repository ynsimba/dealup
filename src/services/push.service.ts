import { supabase } from '@/lib/supabase'

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const output = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i)
  }
  return output
}

export const pushService = {
  isSupported() {
    return (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
    )
  },

  async getPermission() {
    if (!this.isSupported()) return 'denied' as NotificationPermission
    return Notification.permission
  },

  async requestPermission() {
    if (!this.isSupported()) return false
    const permission = await Notification.requestPermission()
    return permission === 'granted'
  },

  async subscribe(userId: string) {
    const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
    if (!vapidPublicKey) {
      throw new Error('VITE_VAPID_PUBLIC_KEY non configurée')
    }

    const registration = await navigator.serviceWorker.ready
    let subscription = await registration.pushManager.getSubscription()

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      })
    }

    const json = subscription.toJSON()
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      throw new Error('Abonnement push invalide')
    }

    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: userId,
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth_key: json.keys.auth,
        user_agent: navigator.userAgent,
      },
      { onConflict: 'user_id,endpoint' }
    )
    if (error) throw error

    return subscription
  },

  async unsubscribe(userId: string) {
    const registration = await navigator.serviceWorker.ready
    const subscription = await registration.pushManager.getSubscription()
    if (subscription) {
      await subscription.unsubscribe()
      await supabase
        .from('push_subscriptions')
        .delete()
        .eq('user_id', userId)
        .eq('endpoint', subscription.endpoint)
    }
  },

  showLocalNotification(title: string, options?: NotificationOptions) {
    if (typeof window === 'undefined' || Notification.permission !== 'granted') return
    if (document.visibilityState === 'visible') return
    void registrationSafe().then((reg) => {
      if (reg) {
        void reg.showNotification(title, {
          icon: '/icon.png',
          badge: '/icon.png',
          ...options,
        })
      } else {
        new Notification(title, { icon: '/icon.png', ...options })
      }
    })
  },
}

async function registrationSafe() {
  if (!('serviceWorker' in navigator)) return null
  return navigator.serviceWorker.ready
}
