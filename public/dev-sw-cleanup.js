;(function () {
  var host = location.hostname
  if (host !== 'localhost' && host !== '127.0.0.1') return

  if (navigator.serviceWorker) {
    navigator.serviceWorker.getRegistrations().then(function (registrations) {
      registrations.forEach(function (registration) {
        registration.unregister()
      })
    })
  }

  if (window.caches) {
    caches.keys().then(function (keys) {
      keys.forEach(function (key) {
        caches.delete(key)
      })
    })
  }
})()
