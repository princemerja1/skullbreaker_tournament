const { google } = require('googleapis');
const path = require('path');

// Points directly to your credentials file relative to this script
const KEY_FILE_PATH = path.join(__dirname, '../credentials.json');

const auth = new google.auth.GoogleAuth({
  keyFile: KEY_FILE_PATH,
  scopes: ['https://www.googleapis.com/auth/indexing'],
});

async function runTest() {
  try {
    console.log("----------------------------------------");
    console.log("Reading credentials file from disk...");
    console.log(`Path: ${KEY_FILE_PATH}`);
    console.log("Sending live request to index target...");

    const authClient = await auth.getClient();
    const indexing = google.indexing({ version: 'v3', auth: authClient });

    const response = await indexing.urlNotifications.publish({
      requestBody: {
        url: 'https://skullbreaker.in',
        type: 'URL_UPDATED'
      }
    });

    console.log("----------------------------------------");
    console.log("✅ SUCCESS: Google Indexing API responded.");
    console.log(response.data);
    console.log("----------------------------------------");
  } catch (error) {
    console.log("----------------------------------------");
    console.error("❌ ERROR: Request failed.");
    console.error(error.message);
    console.log("----------------------------------------");
  }
}

runTest();