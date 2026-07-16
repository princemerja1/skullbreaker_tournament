const matchId = "f79098a8-f618-424d-8a60-e7c10d8c7d3f"; // Pending Match ID on deployed database
const webhookUrl = `http://localhost:3000/api/match-update?match_id=${matchId}`;
const apiKey = "secret_key_123";

// Mock payload in in_game_overlay format
const livePayload = {
  screen_type: "in_game_overlay",
  remaining_players: 48,
  remaining_teams: 16,
  scroll_offset: 0,
  slots: {
    "05": {
      grid_position: { row: 0, col: 0 },
      players: [
        { index: 0, name: "7TEENXGOD8", eliminations: 3, alive: true },
        { index: 1, name: "7TEENXERROR", eliminations: 2, alive: true },
        { index: 2, name: "7TEENxch raj", eliminations: 1, alive: false },
        { index: 3, name: "SHIV", eliminations: 1, alive: true }
      ]
    }
  }
};

// Mock payload in match_results format
const finalPayload = {
  screen_type: "match_results",
  ranks: {
    "rank_1": {
      rank: 1,
      players: [
        { index: 0, name: "7TEENXGOD8", finishes: 5 },
        { index: 1, name: "7TEENXERROR", finishes: 4 },
        { index: 2, name: "7TEENxch raj", finishes: 2 },
        { index: 3, name: "SHIV", finishes: 3 }
      ]
    }
  }
};

async function runTests() {
  console.log("Sending live overlay payload...");
  try {
    const liveResponse = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify(livePayload)
    });
    const liveData = await liveResponse.json();
    console.log("Live Overlay Response Status:", liveResponse.status);
    console.log("Live Overlay Response Data:", liveData);

    console.log("\nSending final results payload...");
    const finalResponse = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify(finalPayload)
    });
    const finalData = await finalResponse.json();
    console.log("Final Results Response Status:", finalResponse.status);
    console.log("Final Results Response Data:", finalData);
  } catch (error) {
    console.error("Test execution failed:", error);
  }
}

runTests();
