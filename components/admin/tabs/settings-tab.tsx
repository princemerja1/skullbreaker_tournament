import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateSettings } from "@/app/actions/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { Settings } from "@/types";

export function SettingsTab({ settings }: { settings: Settings }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-white mb-4">Settings</h2>
      <Card>
        <CardHeader>
          <CardTitle>Tournament Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={async (fd) => {
              const r = await updateSettings(fd);
              setMessage(r?.error ?? "Settings saved");
              router.refresh();
            }}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div>
              <Label>Tournament Name</Label>
              <Input
                name="tournament_name"
                defaultValue={settings.tournament_name}
              />
            </div>
            <div>
              <Label>Entry Fee (₹)</Label>
              <Input
                name="entry_fee"
                type="number"
                defaultValue={settings.entry_fee}
              />
            </div>
            <div>
              <Label>Max Teams</Label>
              <Input
                name="max_teams"
                type="number"
                defaultValue={settings.max_teams}
              />
            </div>
            <div>
              <Label>Tournament Date</Label>
              <Input
                name="tournament_date"
                type="datetime-local"
                defaultValue={settings.tournament_date.slice(0, 16)}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Banner Image URL</Label>
              <Input
                name="banner_url"
                defaultValue={settings.banner_url ?? ""}
              />
            </div>
            <div>
              <Label>Status</Label>
              <select
                name="tournament_status"
                defaultValue={settings.tournament_status}
                className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm"
              >
                <option value="open">Open</option>
                <option value="closed">Closed</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <Label>Tournament Started</Label>
                <p className="text-sm text-zinc-400">
                  Enable this when matches begin
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="tournament_started"
                  name="tournament_started"
                  type="checkbox"
                  defaultChecked={settings.tournament_started}
                  className="h-5 w-5 rounded border border-zinc-700 bg-zinc-900 text-brand focus:ring-brand"
                />
                <label
                  htmlFor="tournament_started"
                  className="text-sm text-zinc-200"
                >
                  Started
                </label>
              </div>
            </div>
            <div className="sm:col-span-2 border-t border-zinc-800 pt-4 mt-2">
              <h3 className="text-lg font-bold text-brand mb-3">Round 1 Settings</h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label>Round 1 Map</Label>
                  <select
                    name="r1_map"
                    defaultValue={settings.r1_map}
                    className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
                  >
                    <option value="Erangel">Erangel</option>
                    <option value="Rondo">Rondo</option>
                    <option value="Miramar">Miramar</option>
                  </select>
                </div>
                <div>
                  <Label>Round 1 Room ID</Label>
                  <Input name="r1_room_id" defaultValue={settings.r1_room_id ?? ""} />
                </div>
                <div>
                  <Label>Round 1 Password</Label>
                  <Input name="r1_room_pass" defaultValue={settings.r1_room_pass ?? ""} />
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 border-t border-zinc-800 pt-4">
              <h3 className="text-lg font-bold text-brand mb-3">Round 2 Settings</h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label>Round 2 Map</Label>
                  <select
                    name="r2_map"
                    defaultValue={settings.r2_map}
                    className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
                  >
                    <option value="Erangel">Erangel</option>
                    <option value="Rondo">Rondo</option>
                    <option value="Miramar">Miramar</option>
                  </select>
                </div>
                <div>
                  <Label>Round 2 Room ID</Label>
                  <Input name="r2_room_id" defaultValue={settings.r2_room_id ?? ""} />
                </div>
                <div>
                  <Label>Round 2 Password</Label>
                  <Input name="r2_room_pass" defaultValue={settings.r2_room_pass ?? ""} />
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 border-t border-zinc-800 pt-4 pb-2">
              <h3 className="text-lg font-bold text-brand mb-3">Round 3 Settings</h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label>Round 3 Map</Label>
                  <select
                    name="r3_map"
                    defaultValue={settings.r3_map}
                    className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
                  >
                    <option value="Erangel">Erangel</option>
                    <option value="Rondo">Rondo</option>
                    <option value="Miramar">Miramar</option>
                  </select>
                </div>
                <div>
                  <Label>Round 3 Room ID</Label>
                  <Input name="r3_room_id" defaultValue={settings.r3_room_id ?? ""} />
                </div>
                <div>
                  <Label>Round 3 Password</Label>
                  <Input name="r3_room_pass" defaultValue={settings.r3_room_pass ?? ""} />
                </div>
              </div>
            </div>
            
            <div className="sm:col-span-2 border-t border-zinc-800 pt-4 pb-2">
              <h3 className="text-lg font-bold text-brand mb-3">Prize Pool Distribution</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <Label>1st Prize</Label>
                  <Input name="prize_1" type="text" defaultValue={settings.prize_1 ?? ""} placeholder="e.g. ₹5000" />
                </div>
                <div>
                  <Label>2nd Prize</Label>
                  <Input name="prize_2" type="text" defaultValue={settings.prize_2 ?? ""} placeholder="e.g. ₹2500" />
                </div>
                <div>
                  <Label>3rd Prize</Label>
                  <Input name="prize_3" type="text" defaultValue={settings.prize_3 ?? ""} placeholder="e.g. ₹1000" />
                </div>
                <div>
                  <Label>4th Prize</Label>
                  <Input name="prize_4" type="text" defaultValue={settings.prize_4 ?? ""} placeholder="e.g. Free Slot" />
                </div>
              </div>
            </div>

            <div className="sm:col-span-2 border-t border-zinc-800 pt-4 mt-2">
              <Label>WhatsApp Group Link</Label>
              <Input name="whatsapp_group_link" type="url" defaultValue={settings.whatsapp_group_link ?? ""} placeholder="https://chat.whatsapp.com/..." />
            </div>
            <div>
              <Label>Overlay Display Round</Label>
              <select
                name="active_round"
                defaultValue={settings.active_round ?? "overall"}
                className="flex h-10 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
              >
                <option value="overall">Overall Standings</option>
                <option value="r1">Round 1 ({settings.r1_map})</option>
                <option value="r2">Round 2 ({settings.r2_map})</option>
                <option value="r3">Round 3 ({settings.r3_map})</option>
                <option value="auto">Auto Cycle / Rotate</option>
              </select>
            </div>
            <div className="flex items-end w-full">
              <Button type="submit" className="w-full sm:w-auto">
                Save Settings
              </Button>
            </div>
          </form>
          {message && <p className="mt-2 text-sm text-zinc-400">{message}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
