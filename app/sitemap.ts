import { MetadataRoute } from 'next'
import { createServiceClient } from '@/lib/supabase/server'
import { branding } from '@/config/branding'
import { filterSpouralTournaments } from '@/lib/tournament-scope'

export const dynamic = 'force-dynamic'
export const revalidate = 86400 // Revalidate sitemap daily (24 hours)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = branding.urls.appUrl.replace(/\/$/, '')
  const orgHubUrl = `${baseUrl}/org`

  // Define static routes for main platform
  const staticPaths = [
    '',
    '/tournaments',
    '/contact',
    '/fairplay',
    '/media',
    '/rules',
    '/sponsors',
    '/terms',
    '/privacy',
    '/refund',
    '/org/status',
  ]

  const sitemapEntries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: path === '' || path === '/tournaments' ? 'daily' : 'weekly',
    priority: path === '' ? 1.0 : 0.8,
  }))

  sitemapEntries.push({
    url: orgHubUrl,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.95,
  })

  try {
    const supabase = createServiceClient()

    // 1. Fetch SPOURAL'27 Tournament only
    const { data: rawTournaments } = await supabase
      .from('tournaments')
      .select('name, slug, updated_at, org_id, point_system')
      .not('slug', 'like', '%-admin')

    const tournaments = filterSpouralTournaments(rawTournaments || [])

    if (tournaments) {
      tournaments.forEach((t) => {
        const lastMod = t.updated_at ? new Date(t.updated_at) : new Date()
        
        sitemapEntries.push({
          url: `${baseUrl}/tournaments/${t.slug}`,
          lastModified: lastMod,
          changeFrequency: 'daily',
          priority: 0.7,
        })

        sitemapEntries.push({
          url: `${baseUrl}/tournaments/${t.slug}/matches`,
          lastModified: lastMod,
          changeFrequency: 'daily',
          priority: 0.6,
        })

        sitemapEntries.push({
          url: `${baseUrl}/tournaments/${t.slug}/leaderboard`,
          lastModified: lastMod,
          changeFrequency: 'daily',
          priority: 0.6,
        })

        sitemapEntries.push({
          url: `${baseUrl}/tournaments/${t.slug}/register`,
          lastModified: lastMod,
          changeFrequency: 'daily',
          priority: 0.6,
        })
      })
    }

    // 2. Fetch Active Partner Organizations
    const { data: orgs } = await supabase
      .from('organizations')
      .select('slug, updated_at')
      .eq('deal_status', 'active')
      .eq('is_archived', false)

    if (orgs) {
      orgs.forEach((o) => {
        const lastMod = o.updated_at ? new Date(o.updated_at) : new Date()

        sitemapEntries.push({
          url: `${baseUrl}/o/${o.slug}`,
          lastModified: lastMod,
          changeFrequency: 'daily',
          priority: 0.8,
        })

        sitemapEntries.push({
          url: `${baseUrl}/o/${o.slug}/tournaments`,
          lastModified: lastMod,
          changeFrequency: 'daily',
          priority: 0.75,
        })
      })
    }
  } catch (error) {
    console.error('Error generating sitemap dynamically:', error)
  }

  return sitemapEntries
}
