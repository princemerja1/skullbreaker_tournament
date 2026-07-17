import { MetadataRoute } from 'next'
import { createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const revalidate = 86400 // Revalidate sitemap daily (24 hours)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.skullbreaker.in'

  // Define static routes
  const staticPaths = [
    '',
    '/tournaments',
    '/rosters',
    '/news',
    '/contact',
    '/creators',
    '/fairplay',
    '/media',
    '/rules',
    '/sponsors',
    '/terms',
    '/privacy',
    '/refund',
  ]

  const sitemapEntries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === '' || path === '/tournaments' ? 'daily' : 'weekly',
    priority: path === '' ? 1.0 : 0.8,
  }))

  try {
    const supabase = createServiceClient()

    // 1. Fetch Tournaments
    const { data: tournaments } = await supabase
      .from('tournaments')
      .select('slug, updated_at')
      .not('slug', 'like', '%-admin')

    if (tournaments) {
      // Admin-only tournaments (slugs ending with "-admin") are excluded at the query level
      tournaments.forEach((t) => {
        const lastMod = t.updated_at ? new Date(t.updated_at) : new Date()
        
        // Base tournament page
        sitemapEntries.push({
          url: `${baseUrl}/tournaments/${t.slug}`,
          lastModified: lastMod,
          changeFrequency: 'daily',
          priority: 0.7,
        })

        // Tournament matches page
        sitemapEntries.push({
          url: `${baseUrl}/tournaments/${t.slug}/matches`,
          lastModified: lastMod,
          changeFrequency: 'daily',
          priority: 0.6,
        })

        // Tournament leaderboard page
        sitemapEntries.push({
          url: `${baseUrl}/tournaments/${t.slug}/leaderboard`,
          lastModified: lastMod,
          changeFrequency: 'daily',
          priority: 0.6,
        })

        // Tournament registration page
        sitemapEntries.push({
          url: `${baseUrl}/tournaments/${t.slug}/register`,
          lastModified: lastMod,
          changeFrequency: 'daily',
          priority: 0.6,
        })
      })
    }

    // 2. Fetch News / Content
    const { data: news } = await supabase
      .from('content')
      .select('slug, updated_at')
      .eq('type', 'news')

    if (news) {
      news.forEach((n) => {
        const lastMod = n.updated_at ? new Date(n.updated_at) : new Date()
        sitemapEntries.push({
          url: `${baseUrl}/news/${n.slug}`,
          lastModified: lastMod,
          changeFrequency: 'monthly',
          priority: 0.6,
        })
      })
    }
  } catch (error) {
    console.error('Error generating sitemap dynamically:', error)
  }

  return sitemapEntries
}
