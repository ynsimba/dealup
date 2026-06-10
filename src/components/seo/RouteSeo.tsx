import { useLocation, useSearchParams } from 'react-router-dom'
import { SeoHead } from './SeoHead'
import {
  SEO_PAGES,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  isListingDetailPath,
  shouldNoIndex,
} from '@/lib/seo'

export function RouteSeo() {
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()

  if (isListingDetailPath(pathname)) {
    return null
  }

  if (shouldNoIndex(pathname)) {
    return <SeoHead noindex />
  }

  if (pathname === '/') {
    return (
      <SeoHead
        title={SEO_PAGES.home.title}
        description={SEO_PAGES.home.description}
        path={SEO_PAGES.home.path}
        jsonLd={[buildOrganizationJsonLd(), buildWebSiteJsonLd()]}
      />
    )
  }

  if (pathname === '/search') {
    const flashOnly = searchParams.get('flash') === '1'
    const query = searchParams.get('search')?.trim()

    if (query) {
      const searchPath = `/search?search=${encodeURIComponent(query)}`
      return (
        <SeoHead
          title={`Résultats pour « ${query} »`}
          description={`Annonces correspondant à « ${query} » sur DEALUP. Achetez, vendez et louez en toute sécurité.`}
          path={searchPath}
        />
      )
    }

    const config = flashOnly ? SEO_PAGES.flashSearch : SEO_PAGES.search
    return (
      <SeoHead
        title={config.title}
        description={config.description}
        path={config.path}
      />
    )
  }

  if (pathname === '/terms') {
    return (
      <SeoHead
        title={SEO_PAGES.terms.title}
        description={SEO_PAGES.terms.description}
        path={SEO_PAGES.terms.path}
      />
    )
  }

  if (pathname === '/privacy') {
    return (
      <SeoHead
        title={SEO_PAGES.privacy.title}
        description={SEO_PAGES.privacy.description}
        path={SEO_PAGES.privacy.path}
      />
    )
  }

  return <SeoHead />
}
