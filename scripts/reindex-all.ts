import dotenv from 'dotenv';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { notifyGoogleIndexingBatch, getDailyQuotaStatus } from '../lib/googleIndexing';

// Load environment variables from .env.local
dotenv.config({ path: path.join(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("Error: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function main() {
  console.log("==================================================");
  console.log("Starting Google Indexing backfill / reindex-all...");
  console.log("==================================================");

  try {
    // 1. Fetch all tournaments
    console.log("Fetching tournaments from Supabase...");
    const { data: tournaments, error: tErr } = await supabase
      .from('tournaments')
      .select('slug');

    if (tErr) {
      throw new Error(`Failed to fetch tournaments: ${tErr.message}`);
    }
    console.log(`Fetched ${tournaments?.length || 0} tournaments.`);

    // 2. Fetch all news content
    console.log("Fetching news from Supabase...");
    const { data: news, error: nErr } = await supabase
      .from('content')
      .select('slug')
      .eq('type', 'news');

    if (nErr) {
      throw new Error(`Failed to fetch news: ${nErr.message}`);
    }
    console.log(`Fetched ${news?.length || 0} news items.`);

    // 3. Construct all derived URLs
    const entries: { url: string; type: 'URL_UPDATED' | 'URL_DELETED' }[] = [];

    // Add static Home and Roster pages
    entries.push(
      { url: 'https://www.skullbreaker.in', type: 'URL_UPDATED' },
      { url: 'https://www.skullbreaker.in/rosters', type: 'URL_UPDATED' }
    );

    if (tournaments) {
      for (const t of tournaments) {
        if (!t.slug) continue;
        entries.push(
          { url: `https://www.skullbreaker.in/tournaments/${t.slug}`, type: 'URL_UPDATED' },
          { url: `https://www.skullbreaker.in/tournaments/${t.slug}/matches`, type: 'URL_UPDATED' },
          { url: `https://www.skullbreaker.in/tournaments/${t.slug}/leaderboard`, type: 'URL_UPDATED' },
          { url: `https://www.skullbreaker.in/tournaments/${t.slug}/register`, type: 'URL_UPDATED' }
        );
      }
    }

    if (news) {
      for (const n of news) {
        if (!n.slug) continue;
        entries.push({ url: `https://www.skullbreaker.in/news/${n.slug}`, type: 'URL_UPDATED' });
      }
    }

    const totalUrls = entries.length;
    console.log(`Constructed ${totalUrls} derived URLs for indexing.`);

    if (totalUrls === 0) {
      console.log("No URLs to index. Exiting.");
      return;
    }

    // 4. Submit to Google Indexing Batch API
    console.log("Submitting URLs to Google Indexing API in batches...");
    
    const initialQuota = getDailyQuotaStatus();
    console.log(`Initial daily quota status: ${initialQuota.used}/200 used, ${initialQuota.remaining} remaining.`);

    if (initialQuota.remaining <= 0) {
      console.log("Daily quota already exhausted. Skipping all URLs.");
      return;
    }

    // Submit all entries; the library handles batching & quota limits internally
    await notifyGoogleIndexingBatch(entries);

    // Get final quota status
    const finalQuota = getDailyQuotaStatus();
    const submittedCount = finalQuota.used - initialQuota.used;
    const skippedCount = totalUrls - submittedCount;

    console.log("==================================================");
    console.log("Indexing backfill execution completed.");
    console.log(`Submitted ${finalQuota.used}/200 daily quota, ${skippedCount} skipped (quota exceeded).`);
    console.log("==================================================");
  } catch (error: any) {
    console.error("Backfill failed:", error.message || error);
    process.exit(1);
  }
}

main();
