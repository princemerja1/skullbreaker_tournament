import { google } from 'googleapis';
import path from 'path';

// Daily quota tracking (in-memory counter)
let dailyCount = 0;
let lastResetDate = getUTCDayString();

// Helper to get current date in YYYY-MM-DD format (UTC)
function getUTCDayString(): string {
  return new Date().toISOString().split('T')[0];
}

// Check and update quota tracker, returns the number of allowed submissions
function checkAndUpdateQuota(requestedCount: number): number {
  const today = getUTCDayString();
  if (today !== lastResetDate) {
    dailyCount = 0;
    lastResetDate = today;
  }

  if (dailyCount >= 200) {
    return 0;
  }

  const allowed = Math.min(requestedCount, 200 - dailyCount);
  dailyCount += allowed;
  return allowed;
}

// Retrieve current daily quota used (useful for logging / backfill scripts)
export function getDailyQuotaStatus() {
  const today = getUTCDayString();
  if (today !== lastResetDate) {
    dailyCount = 0;
    lastResetDate = today;
  }
  return {
    used: dailyCount,
    remaining: 200 - dailyCount,
  };
}

let authClientInstance: any = null;

// Authenticate and retrieve the bearer access token
async function getGoogleAuthToken(): Promise<string | null> {
  try {
    if (!authClientInstance) {
      const credsJson = process.env.GOOGLE_INDEXING_CREDENTIALS_JSON;
      if (credsJson) {
        console.log('[Google Indexing] Detecting GOOGLE_INDEXING_CREDENTIALS_JSON environment variable.');
        const credentials = JSON.parse(credsJson);
        authClientInstance = new google.auth.GoogleAuth({
          credentials,
          scopes: ['https://www.googleapis.com/auth/indexing'],
        });
      } else {
        const KEY_FILE_PATH = path.join(process.cwd(), 'credentials.json');
        console.log(`[Google Indexing] No environment variable found. Falling back to keyFile: ${KEY_FILE_PATH}`);
        authClientInstance = new google.auth.GoogleAuth({
          keyFile: KEY_FILE_PATH,
          scopes: ['https://www.googleapis.com/auth/indexing'],
        });
      }
    }

    const token = await authClientInstance.getAccessToken();
    return typeof token === 'string' ? token : (token && (token as any).token) || null;
  } catch (err: any) {
    console.error('[Google Indexing] Failed to authenticate with Google APIs:', err.message || err);
    return null;
  }
}

/**
 * Notifies Google Indexing API of a single URL change (publish or update / deletion).
 * This function will catch and log all errors, ensuring it never throws to the caller.
 * Skips execution during local development (NODE_ENV === 'development').
 */
export async function notifyGoogleIndexing(url: string, type: 'URL_UPDATED' | 'URL_DELETED') {
  try {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Google Indexing] Skipping submission in local development (NODE_ENV === 'development') for: ${url} (${type})`);
      return;
    }

    const allowed = checkAndUpdateQuota(1);
    if (allowed === 0) {
      console.warn(`[Google Indexing] Quota exceeded (200/day). Skipping submission for: ${url}`);
      return;
    }

    const accessToken = await getGoogleAuthToken();
    if (!accessToken) {
      console.error(`[Google Indexing] Could not retrieve access token. Skipping: ${url}`);
      return;
    }

    const response = await fetch('https://indexing.googleapis.com/v3/urlNotifications:publish', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ url, type }),
    });

    if (response.ok) {
      const data = await response.json();
      console.log(`[Google Indexing] Successfully submitted URL: ${url} (${type}). Response:`, data);
    } else {
      const errText = await response.text();
      console.error(`[Google Indexing] API Error for URL ${url} (${type}) [HTTP ${response.status}]: ${errText}`);
    }
  } catch (error: any) {
    console.error(`[Google Indexing] Exception during URL notification for ${url}:`, error.message || error);
  }
}

/**
 * Notifies Google Indexing API of multiple URL changes using the batch endpoint.
 * Groups requests in chunks of up to 100 URLs to respect Google's batch limits.
 * This function will catch and log all errors, ensuring it never throws to the caller.
 * Skips execution during local development (NODE_ENV === 'development').
 */
export async function notifyGoogleIndexingBatch(entries: { url: string; type: 'URL_UPDATED' | 'URL_DELETED' }[]) {
  if (entries.length === 0) return;

  try {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Google Indexing Batch] Skipping submission in local development (NODE_ENV === 'development') for ${entries.length} URLs.`);
      return;
    }

    // Check daily quota
    const allowedCount = checkAndUpdateQuota(entries.length);
    if (allowedCount === 0) {
      console.warn(`[Google Indexing Batch] Quota exceeded (200/day). Skipping all ${entries.length} URLs.`);
      return;
    }

    const toSubmit = entries.slice(0, allowedCount);
    const skippedCount = entries.length - allowedCount;
    if (skippedCount > 0) {
      console.warn(`[Google Indexing Batch] Quota approaching. Submitting ${allowedCount} URLs, skipping ${skippedCount} URLs.`);
    }

    // Process in chunks of 100
    const chunkSize = 100;
    for (let chunkStart = 0; chunkStart < toSubmit.length; chunkStart += chunkSize) {
      const chunk = toSubmit.slice(chunkStart, chunkStart + chunkSize);
      await submitBatchChunk(chunk);
    }
  } catch (error: any) {
    console.error(`[Google Indexing Batch] Exception during batch submission process:`, error.message || error);
  }
}

// Internal helper to submit a chunk of up to 100 URLs to the batch endpoint
async function submitBatchChunk(chunk: { url: string; type: 'URL_UPDATED' | 'URL_DELETED' }[]) {
  try {
    const accessToken = await getGoogleAuthToken();
    if (!accessToken) {
      console.error(`[Google Indexing Batch] Could not retrieve access token. Skipping chunk of ${chunk.length} URLs.`);
      return;
    }

    const boundary = '===googleindexingboundary===';
    let body = '';
    for (let i = 0; i < chunk.length; i++) {
      const entry = chunk[i];
      body += `--${boundary}\r\n`;
      body += 'Content-Type: application/http\r\n';
      body += `Content-ID: ${i}\r\n\r\n`;
      body += 'POST /v3/urlNotifications:publish HTTP/1.1\r\n';
      body += 'Content-Type: application/json\r\n';
      body += 'Content-Length: ' + Buffer.byteLength(JSON.stringify({ url: entry.url, type: entry.type })) + '\r\n\r\n';
      body += JSON.stringify({ url: entry.url, type: entry.type }) + '\r\n';
    }
    body += `--${boundary}--\r\n`;

    const response = await fetch('https://indexing.googleapis.com/batch', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/mixed; boundary=${boundary}`,
        'Authorization': `Bearer ${accessToken}`,
      },
      body: body,
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`[Google Indexing Batch] Batch HTTP Error [HTTP ${response.status}]: ${errText}`);
      return;
    }

    const text = await response.text();
    const boundaryHeader = response.headers.get('content-type');
    const boundaryMatch = boundaryHeader?.match(/boundary=([^;]+)/);
    const respBoundary = boundaryMatch ? boundaryMatch[1] : null;

    if (respBoundary) {
      const parts = text.split(`--${respBoundary}`);
      for (const part of parts) {
        if (part.includes('Content-ID: response-')) {
          const idMatch = part.match(/Content-ID:\s*response-(\d+)/);
          const index = idMatch ? parseInt(idMatch[1], 10) : null;

          const statusMatch = part.match(/HTTP\/1\.[01]\s+(\d+)/);
          const statusCode = statusMatch ? parseInt(statusMatch[1], 10) : null;

          if (index !== null && statusCode !== null) {
            const entry = chunk[index];
            if (statusCode >= 200 && statusCode < 300) {
              console.log(`[Google Indexing Batch] Success for ${entry.url} (${entry.type})`);
            } else {
              console.error(`[Google Indexing Batch] Error for ${entry.url} (${entry.type}) [HTTP ${statusCode}]`);
            }
          }
        }
      }
    } else {
      console.log(`[Google Indexing Batch] Batch chunk of ${chunk.length} URLs submitted successfully, but response boundary could not be parsed.`);
    }
  } catch (error: any) {
    console.error(`[Google Indexing Batch] Error submitting chunk:`, error.message || error);
  }
}
