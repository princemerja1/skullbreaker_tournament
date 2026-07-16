import asyncio
import os
import json
import ocr_engine

async def main():
    public_dir = r"e:\Projects\CodeLab\System_tools\tournamnet_ocr\public"
    files = [f for f in os.listdir(public_dir) if f.endswith(".jpeg") or f.endswith(".jpg")]
    
    print(f"Found {len(files)} screenshot files for verification.\n")
    
    for f in sorted(files):
        path = os.path.join(public_dir, f)
        print("=" * 80)
        print(f"PROCESSING FILE: {f}")
        print("=" * 80)
        
        result = await ocr_engine.process_image(path)
        
        if "error" in result:
            print(f"Error processing image: {result['error']}")
            continue
            
        screen_type = result.get("screen_type")
        print(f"Detected Screen Type: {screen_type}")
        
        if screen_type == "in_game_overlay":
            print(f"Match Stats: Remaining Players = {result.get('remaining_players')}, Teams = {result.get('remaining_teams')}")
            print(f"Reconciled Scroll Offset = {result.get('scroll_offset')}")
            print("\nActive Cards Extracted:")
            for slot, data in sorted(result["slots"].items(), key=lambda x: int(x[0])):
                print(f"  Slot {slot} (Grid Row {data['grid_position']['row']}, Col {data['grid_position']['col']}):")
                for p in data["players"]:
                    status = "ALIVE" if p["alive"] else "DEAD"
                    print(f"    - [{p['index']}] {p['name']} | Kills: {p['eliminations']} | Status: {status}")
                    
        elif screen_type == "match_results":
            print("\nMatch Results Extracted:")
            for rank_key, rank_data in sorted(result["ranks"].items(), key=lambda x: x[1]["rank"]):
                print(f"  Rank {rank_data['rank']}:")
                for p in rank_data["players"]:
                    print(f"    - [{p['index']}] {p['name']} | Finishes: {p['finishes']}")
        print("\n")

if __name__ == "__main__":
    asyncio.run(main())
