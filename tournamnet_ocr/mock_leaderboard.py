import uvicorn
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

app = FastAPI(title="Mock Leaderboard API Receiver")

@app.post("/api/match-update")
async def receive_match_update(request: Request):
    """
    Simulates your website's API endpoint that receives OCR updates.
    """
    try:
        data = await request.json()
        print("\n" + "=" * 60)
        print("MOCK LEADERBOARD: RECEIVED NEW OCR SYNC PAYLOAD")
        print("=" * 60)
        
        screen_type = data.get("screen_type")
        print(f"Screen Type: {screen_type}")
        
        if screen_type == "in_game_overlay":
            print(f"Match Stats: Remaining Players = {data.get('remaining_players')}, Teams = {data.get('remaining_teams')}")
            print(f"Scroll Offset = {data.get('scroll_offset')}")
            print("\nUpdating Leaderboard Database:")
            
            slots = data.get("slots", {})
            for slot_name, slot_data in sorted(slots.items(), key=lambda x: int(x[0])):
                print(f"  Slot {slot_name}:")
                for p in slot_data.get("players", []):
                    status = "ALIVE" if p.get("alive") else "DEAD"
                    print(f"    Player {p.get('index')}: '{p.get('name')}' -> Kills: {p.get('eliminations')} [{status}]")
                    
        elif screen_type == "match_results":
            print("\nFinal Standings Received (Match Completed):")
            ranks = data.get("ranks", {})
            for rank_name, rank_data in sorted(ranks.items(), key=lambda x: x[1].get("rank")):
                print(f"  Rank {rank_data.get('rank')}:")
                for p in rank_data.get("players", []):
                    print(f"    Player {p.get('index')}: '{p.get('name')}' -> Finishes: {p.get('finishes')}")
                    
        print("=" * 60 + "\n")
        
        return JSONResponse(status_code=200, content={"status": "success", "message": "Leaderboard scores updated successfully"})
        
    except Exception as e:
        print(f"Error parsing incoming webhook: {e}")
        return JSONResponse(status_code=400, content={"status": "error", "message": str(e)})

if __name__ == "__main__":
    print("Starting Mock Leaderboard API on http://localhost:5000...")
    print("Point the OCR Dashboard's webhook URL to: http://localhost:5000/api/match-update\n")
    uvicorn.run(app, host="127.0.0.1", port=5000)
