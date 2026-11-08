import { MetadataRoute } from 'next'
import { branding } from '@/config/branding'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = branding.urls.appUrl.replace(/\/$/, '')

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/org', '/o/', '/tournaments/', '/news/'],
        disallow: [
          '/admin/',
          '/secret-admin/',
          '/overlay/',
          '/profile/',
          '/api/',
          '/auth/',
          '/*/admin/',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/admin/', '/api/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  }
}
