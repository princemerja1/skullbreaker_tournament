import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin/',
        '/secret-admin/',
        '/overlay/',
        '/profile/',
        '/api/',
        '/auth/',
      ],
    },
    sitemap: 'https://www.skullbreaker.in/sitemap.xml',
  }
}
