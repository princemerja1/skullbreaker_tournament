"use client";

import { useState, useEffect } from "react";
import { adminLogout } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Settings, Team, LeaderboardEntry } from "@/types";
import { LogOut, LayoutDashboard, Settings as SettingsIcon, Users, Trophy, Menu, X } from "lucide-react";

import { OverviewTab } from "./tabs/overview-tab";
import { SettingsTab } from "./tabs/settings-tab";
import { TeamsTab } from "./tabs/teams-tab";
import { LeaderboardTab } from "./tabs/leaderboard-tab";

interface AdminTeam extends Team {
  players?: { id: string; player_name: string; is_substitute: boolean; r1_kills?: number; r2_kills?: number; r3_kills?: number }[];
  leaderboard?: LeaderboardEntry | LeaderboardEntry[];
}

interface AdminDashboardProps {
  settings: Settings;
  teams: AdminTeam[];
  registeredCount: number;
  totalRevenue: number;
}

export function AdminDashboard({
  settings,
  teams,
  registeredCount,
  totalRevenue,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "settings" | "teams" | "leaderboard">("overview");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("adminActiveTab");
    if (saved && ["overview", "settings", "teams", "leaderboard"].includes(saved)) {
      setTimeout(() => {
        setActiveTab(saved as typeof activeTab);
      }, 0);
    }
  }, []);

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab);
    localStorage.setItem("adminActiveTab", tab);
    setIsSidebarOpen(false);
  };

  return (
    <div className="flex flex-col md:flex-row gap-6 min-h-[80vh]">
      {/* Mobile Sidebar Toggle */}
      <div className="md:hidden flex items-center justify-between bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
        <h1 className="text-xl font-bold text-brand">Admin Panel</h1>
        <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
          {isSidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </Button>
      </div>

      {/* Sidebar */}
      <div className={`md:w-64 flex-shrink-0 space-y-2 ${isSidebarOpen ? "block" : "hidden md:block"}`}>
        <Card className="h-full bg-zinc-900/50 border-zinc-800 sticky top-24">
          <CardContent className="p-4 flex flex-col h-full gap-2">
            <h2 className="text-lg font-bold text-brand mb-4 px-2 hidden md:block">Admin Dashboard</h2>
            <Button
              variant={activeTab === "overview" ? "default" : "ghost"}
              className={`w-full justify-start ${activeTab === "overview" ? "bg-brand text-black hover:bg-brand/90" : "hover:text-brand"}`}
              onClick={() => handleTabChange("overview")}
            >
              <LayoutDashboard className="mr-2 h-4 w-4" /> Overview
            </Button>
            <Button
              variant={activeTab === "settings" ? "default" : "ghost"}
              className={`w-full justify-start ${activeTab === "settings" ? "bg-brand text-black hover:bg-brand/90" : "hover:text-brand"}`}
              onClick={() => handleTabChange("settings")}
            >
              <SettingsIcon className="mr-2 h-4 w-4" /> Settings
            </Button>
            <Button
              variant={activeTab === "teams" ? "default" : "ghost"}
              className={`w-full justify-start ${activeTab === "teams" ? "bg-brand text-black hover:bg-brand/90" : "hover:text-brand"}`}
              onClick={() => handleTabChange("teams")}
            >
              <Users className="mr-2 h-4 w-4" /> Teams
            </Button>
            <Button
              variant={activeTab === "leaderboard" ? "default" : "ghost"}
              className={`w-full justify-start ${activeTab === "leaderboard" ? "bg-brand text-black hover:bg-brand/90" : "hover:text-brand"}`}
              onClick={() => handleTabChange("leaderboard")}
            >
              <Trophy className="mr-2 h-4 w-4" /> Leaderboard
            </Button>
            <div className="mt-auto pt-4 border-t border-zinc-800">
              <form action={adminLogout}>
                <Button type="submit" variant="destructive" className="w-full justify-start mt-2">
                  <LogOut className="mr-2 h-4 w-4" /> Logout
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0">
        {activeTab === "overview" && (
          <OverviewTab settings={settings} registeredCount={registeredCount} totalRevenue={totalRevenue} />
        )}
        {activeTab === "settings" && (
          <SettingsTab settings={settings} />
        )}
        {activeTab === "teams" && (
          <TeamsTab teams={teams} settings={settings} />
        )}
        {activeTab === "leaderboard" && (
          <LeaderboardTab teams={teams} settings={settings} />
        )}
      </div>
    </div>
  );
}
