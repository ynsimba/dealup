const FAVICON_ZOOM = 1.65

function drawZoomedIcon(
  img: HTMLImageElement,
  size: number,
  zoom: number
): string | null {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const cropSize = Math.min(img.naturalWidth, img.naturalHeight) / zoom
  const sx = (img.naturalWidth - cropSize) / 2
  const sy = (img.naturalHeight - cropSize) / 2
  ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, size, size)

  return canvas.toDataURL('image/png')
}

function upsertLink(rel: string, href: string, sizes?: string) {
  const selector = sizes
    ? `link[rel="${rel}"][sizes="${sizes}"]`
    : `link[rel="${rel}"]`
  let link = document.head.querySelector<HTMLLinkElement>(selector)

  if (!link) {
    link = document.createElement('link')
    link.rel = rel
    if (sizes) link.sizes = sizes
    document.head.appendChild(link)
  }

  link.type = 'image/png'
  link.href = href
}

/** Affiche icon.png plus grand dans l'onglet sans modifier le fichier source. */
export function setupZoomedFavicon(sourceUrl = '/icon.png', zoom = FAVICON_ZOOM) {
  if (typeof window === 'undefined') return

  const img = new Image()
  img.onload = () => {
    document
      .querySelectorAll(
        'link[rel="icon"][href="/icon.png"], link[rel="shortcut icon"][href="/icon.png"], link[rel="apple-touch-icon"][href="/icon.png"]'
      )
      .forEach((el) => el.remove())

    const sizes = [32, 48, 96, 192]

    for (const size of sizes) {
      const dataUrl = drawZoomedIcon(img, size, zoom)
      if (dataUrl) upsertLink('icon', dataUrl, `${size}x${size}`)
    }

    const touchIcon = drawZoomedIcon(img, 180, zoom)
    if (touchIcon) upsertLink('apple-touch-icon', touchIcon)

    const shortcut = drawZoomedIcon(img, 48, zoom)
    if (shortcut) upsertLink('shortcut icon', shortcut)
  }
  img.src = sourceUrl
}
