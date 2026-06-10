function sanitizeNotificationPath(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '/notifications'
  const trimmed = rawUrl.trim()
  if (!trimmed.startsWith('/')) return '/notifications'
  if (trimmed.startsWith('//')) return '/notifications'
  if (trimmed.includes('://')) return '/notifications'
  if (trimmed.includes('\\')) return '/notifications'
  return trimmed
}

self.addEventListener('push', (event) => {
  let data = { title: 'DEALUP', body: 'Nouvelle notification' }
  try {
    if (event.data) {
      data = { ...data, ...event.data.json() }
    }
  } catch {
    if (event.data) {
      data.body = event.data.text()
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icon.png',
      badge: '/icon.png',
      data: data.url ? { url: sanitizeNotificationPath(data.url) } : undefined,
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = sanitizeNotificationPath(event.notification.data?.url || '/notifications')
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(url)
          return client.focus()
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(url)
      }
    })
  )
})
