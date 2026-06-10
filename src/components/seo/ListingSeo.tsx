import { SeoHead } from './SeoHead'
import { buildListingSeo } from '@/lib/seo'
import type { Listing } from '@/types'

interface ListingSeoProps {
  listing: Listing
}

export function ListingSeo({ listing }: ListingSeoProps) {
  const seo = buildListingSeo(listing)

  return (
    <SeoHead
      title={seo.title}
      description={seo.description}
      path={seo.path}
      image={seo.image}
      type="product"
      noindex={seo.noindex}
      jsonLd={seo.jsonLd}
    />
  )
}
