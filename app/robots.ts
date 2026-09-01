import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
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
    sitemap: 'https://www.skullbreaker.in/sitemap.xml',
    host: 'https://www.skullbreaker.in',
  }
}
