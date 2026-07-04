const { google } = require('googleapis');
const path = require('path');

// 1. Force absolute resolution of your .env.local file
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });

async function testGoogleIndexing() {
  try {
    console.log("----------------------------------------");
    console.log("Starting Google Indexing API verification...");

    // 2. Validate environment variables are present
    if (!process.env.GOOGLE_CLIENT_EMAIL) {
      throw new Error("Missing GOOGLE_CLIENT_EMAIL in .env.local");
    }
    if (!process.env.GOOGLE_PRIVATE_KEY) {
      throw new Error("Missing GOOGLE_PRIVATE_KEY in .env.local");
    }

    console.log(`Using Service Account: ${process.env.GOOGLE_CLIENT_EMAIL}`);
    console.log("Cleaning and formatting private key...");

    // 3. Robust key cleaning to protect against bad string escapes
    let rawKey = process.env.GOOGLE_PRIVATE_KEY;
    
    // Strip external wrapper quotes if they accidentally doubled up
    if (rawKey.startsWith('"') && rawKey.endsWith('"')) {
      rawKey = rawKey.slice(1, -1);
    }
    if (rawKey.startsWith("'") && rawKey.endsWith("'")) {
      rawKey = rawKey.slice(1, -1);
    }

    // Fix literal '\n' text characters into real structural system linebreaks
    const formattedPrivateKey = rawKey.replace(/\\n/g, '\n');

    console.log("Authenticating credentials with Google auth servers...");
    
    // 4. Initialize JWT Auth
    const auth = new google.auth.JWT(
      process.env.GOOGLE_CLIENT_EMAIL.trim(),
      null,
      formattedPrivateKey,
      ['https://googleapis.com']
    );

    // Explicitly request a token to verify the key parses correctly
    await auth.authorize();
    console.log("✅ Credentials authenticated successfully!");

    // 5. Initialize the Indexing API client
    const indexing = google.indexing({
      version: 'v3',
      auth: auth,
    });

    const targetUrl = 'https://skullbreaker.in';
    console.log(`Sending live request to index target: ${targetUrl}`);

    const response = await indexing.urlNotifications.publish({
      requestBody: {
        url: targetUrl,
        type: 'URL_UPDATED',
      },
    });

    console.log("----------------------------------------");
    console.log("🎉 SUCCESS! Google Indexing API accepted your site submission.");
    console.log("Google API Token Status:", response.statusText);
    console.log("Notification Details:", response.data.urlNotificationMetadata);
    console.log("----------------------------------------");

  } catch (error) {
    console.log("----------------------------------------");
    console.error("❌ ERROR: Indexing request failed.");
    
    if (error.response && error.response.data && error.response.data.error) {
      console.error(`Google API Server Response (${error.response.data.error.code}):`);
      console.error(error.response.data.error.message);
    } else {
      console.error(error.message);
    }
    console.log("----------------------------------------");
  }
}

testGoogleIndexing();
