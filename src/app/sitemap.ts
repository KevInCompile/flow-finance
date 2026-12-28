import type { MetadataRoute } from 'next'
import { getSiteUrl } from '@/lib/seo'

/** Public, indexable routes only (no /private, /api, /forbbiden). */
export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl()

  return [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ]
}
