"use client";

import { useState, useEffect, useTransition, useMemo } from "react";
import { 
  Tv, 
  Copy, 
  Check, 
  ExternalLink, 
  Radio, 
  RefreshCw, 
  Trophy, 
  Flame, 
  Layers, 
  Clock, 
  Sliders, 
  ChevronRight,
  ShieldAlert,
  Play,
  Download,
  Image,
  Skull,
  Users,
  Calendar
} from "lucide-react";
import { setOverlayRound, downloadTournamentLogos, updateTournamentPointSystem } from "@/app/overlay/overlay-actions";
import { createBrowserClient } from "@/lib/supabase/client";

interface Player {
  id: string;
  player_name: string;
  is_substitute: boolean;
}

interface Team {
  id: string;
  team_name: string;
  logo_url: string;
  payment_status: string;
  tournament_players?: Player[];
}

interface Tournament {
  id: string;
  name: string;
  slug: string;
  status: string;
  game: string;
  point_system: any;
  is_multiple_days?: boolean;
  org_id?: string | null;
  organizations?: any;
  tournament_teams?: Team[];
  tournament_matches?: Array<{ id: string; round_name: string; map_name: string; match_day: number; created_at?: string }>;
}

export function AdminOverlayController({ 
  initialTournaments,
  isOrgAdmin = false
}: { 
  initialTournaments: Tournament[];
  isOrgAdmin?: boolean;
}) {
  const [tournaments, setTournaments] = useState<Tournament[]>(initialTournaments);
  const [selectedId, setSelectedId] = useState<string>(
    initialTournaments.length > 0 ? initialTournaments[0].id : ""
  );
  
  const [bgStyle, setBgStyle] = useState<string>("transparent");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isDownloadingLogos, setIsDownloadingLogos] = useState<boolean>(false);
  const [logoDownloadStatus, setLogoDownloadStatus] = useState<string | null>(null);
  const [origin, setOrigin] = useState<string>("");
  const [isMounted, setIsMounted] = useState<boolean>(false);
  const [filterDay, setFilterDay] = useState<string>("all");
  const [sidebarSearch, setSidebarSearch] = useState<string>("");
  const [sidebarSort, setSidebarSort] = useState<"newest" | "oldest" | "name_asc" | "org_first">("newest");

  useEffect(() => {
    setIsMounted(true);
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    setFilterDay("all");
  }, [selectedId]);

  const selectedTournament = tournaments.find(t => t.id === selectedId);

  const uniqueDays = useMemo(() => {
    if (!selectedTournament || !selectedTournament.tournament_matches) return [];
    const days = selectedTournament.tournament_matches.map(m => m.match_day || 1);
    return Array.from(new Set(days)).sort((a, b) => a - b);
  }, [selectedTournament]);

  const filteredMatchesForSelector = useMemo(() => {
    if (!selectedTournament || !selectedTournament.tournament_matches) return [];
    const matches = filterDay === "all" 
      ? selectedTournament.tournament_matches 
      : selectedTournament.tournament_matches.filter(m => (m.match_day || 1) === parseInt(filterDay));

    return [...matches].sort((a, b) => {
      const dayA = a.match_day || 1;
      const dayB = b.match_day || 1;
      if (dayA !== dayB) return dayA - dayB;

      if (a.created_at && b.created_at && a.created_at !== b.created_at) {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }

      return a.round_name.localeCompare(b.round_name, undefined, { numeric: true, sensitivity: "base" });
    });
  }, [selectedTournament, filterDay]);

  // Auto fallback to "Overall" if no round is set
  const currentRound = selectedTournament?.point_system?.overlay_round || "Overall";

  const handleRoundChange = (newRound: string) => {
    if (!selectedTournament) return;

    // 1. Update local state immediately for instant UI feedback
    setTournaments(prev => prev.map(t => {
      if (t.id === selectedTournament.id) {
        return {
          ...t,
          point_system: {
            ...(t.point_system || {}),
            overlay_round: newRound
          }
        };
      }
      return t;
    }));

    // 2. Broadcast immediately from client side with static channel topic
    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'change_round',
          payload: { slug: selectedTournament.slug, round: newRound }
        }).then(() => {
          setTimeout(() => supabase.removeChannel(channel), 1000);
        });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        supabase.removeChannel(channel);
      }
    });

    // 3. Persist in DB (which also broadcasts on server)
    startTransition(async () => {
      await setOverlayRound(selectedTournament.slug, newRound);
    });
  };

  const handleThemeChange = (newTheme: string) => {
    if (!selectedTournament) return;

    const updatedPointSystem = {
      ...(selectedTournament.point_system || {}),
      overlay_theme: newTheme
    };

    // Update local state first
    setTournaments(prev => prev.map(t => {
      if (t.id === selectedTournament.id) {
        return {
          ...t,
          point_system: updatedPointSystem
        };
      }
      return t;
    }));

    // Broadcast the update so overlays reload immediately
    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'update_data',
          payload: { slug: selectedTournament.slug }
        }).then(() => {
          setTimeout(() => supabase.removeChannel(channel), 1000);
        });
      }
    });

    // Save to database
    startTransition(async () => {
      await updateTournamentPointSystem(selectedTournament.slug, updatedPointSystem);
    });
  };

  const handleTransitionChange = (newTransition: string) => {
    if (!selectedTournament) return;

    const updatedPointSystem = {
      ...(selectedTournament.point_system || {}),
      overlay_transition: newTransition
    };

    // Update local state first
    setTournaments(prev => prev.map(t => {
      if (t.id === selectedTournament.id) {
        return {
          ...t,
          point_system: updatedPointSystem
        };
      }
      return t;
    }));

    // Broadcast the update so overlays reload immediately
    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'update_data',
          payload: { slug: selectedTournament.slug }
        }).then(() => {
          setTimeout(() => supabase.removeChannel(channel), 1000);
        });
      }
    });

    // Save to database
    startTransition(async () => {
      await updateTournamentPointSystem(selectedTournament.slug, updatedPointSystem);
    });
  };

  const handleAutoCycleModeChange = (mode: string, customIntervalSec?: number) => {
    if (!selectedTournament) return;
    const currentAutoCycle = selectedTournament?.point_system?.auto_cycle || {};
    const interval = customIntervalSec || currentAutoCycle.interval || 8;

    const updatedPointSystem = {
      ...(selectedTournament.point_system || {}),
      auto_cycle: {
        ...currentAutoCycle,
        mode,
        interval,
      }
    };

    setTournaments(prev => prev.map(t => {
      if (t.id === selectedTournament.id) {
        return { ...t, point_system: updatedPointSystem };
      }
      return t;
    }));

    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'update_data',
          payload: { slug: selectedTournament.slug }
        }).then(() => {
          setTimeout(() => supabase.removeChannel(channel), 1000);
        });
      }
    });

    startTransition(async () => {
      await updateTournamentPointSystem(selectedTournament.slug, updatedPointSystem);
    });
  };

  const handleElimPositionChange = (position: string) => {
    if (!selectedTournament) return;
    const updatedPointSystem = {
      ...(selectedTournament.point_system || {}),
      elimination_position: position
    };

    setTournaments(prev => prev.map(t => {
      if (t.id === selectedTournament.id) {
        return { ...t, point_system: updatedPointSystem };
      }
      return t;
    }));

    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'change_elim_config',
          payload: { position }
        }).then(() => {
          channel.send({
            type: 'broadcast',
            event: 'update_data',
            payload: { slug: selectedTournament.slug }
          }).then(() => {
            setTimeout(() => supabase.removeChannel(channel), 1000);
          });
        });
      }
    });

    startTransition(async () => {
      await updateTournamentPointSystem(selectedTournament.slug, updatedPointSystem);
    });
  };

  const handleElimDurationChange = (duration: number) => {
    if (!selectedTournament) return;
    const updatedPointSystem = {
      ...(selectedTournament.point_system || {}),
      elimination_duration: duration
    };

    setTournaments(prev => prev.map(t => {
      if (t.id === selectedTournament.id) {
        return { ...t, point_system: updatedPointSystem };
      }
      return t;
    }));

    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'change_elim_config',
          payload: { duration }
        }).then(() => {
          channel.send({
            type: 'broadcast',
            event: 'update_data',
            payload: { slug: selectedTournament.slug }
          }).then(() => {
            setTimeout(() => supabase.removeChannel(channel), 1000);
          });
        });
      }
    });

    startTransition(async () => {
      await updateTournamentPointSystem(selectedTournament.slug, updatedPointSystem);
    });
  };

  const handleTriggerTestElimination = () => {
    if (!selectedTournament) return;
    const rawTeam = selectedTournament.tournament_teams?.[0] as any;
    const sampleTeam = rawTeam?.teams || rawTeam || { team_name: "TEST TEAM ALPHA", id: "test-team" };

    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'team_eliminated',
          payload: {
            teamId: sampleTeam.id || "test-team",
            teamName: sampleTeam.team_name || "TEST TEAM ALPHA",
            placement: 14
          }
        }).then(() => {
          setTimeout(() => supabase.removeChannel(channel), 1000);
        });
      }
    });
  };

  const handleForceSync = () => {
    if (!selectedTournament) return;
    setIsSyncing(true);

    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'update_data',
          payload: { slug: selectedTournament.slug }
        }).then(() => {
          setTimeout(() => {
            supabase.removeChannel(channel);
            setIsSyncing(false);
          }, 1000);
        });
      } else if (status === 'CHANNEL_ERROR' || status === 'CLOSED') {
        setIsSyncing(false);
      }
    });
  };

  const handleDownloadLogos = async () => {
    if (!selectedTournament) return;
    setIsDownloadingLogos(true);
    setLogoDownloadStatus("Downloading verified team logos...");
    
    try {
      const res = await downloadTournamentLogos(selectedTournament.id);
      if (res.error) {
        setLogoDownloadStatus(`Error: ${res.error}`);
      } else {
        const successes = res.results?.filter((r: any) => r.status === "success").length || 0;
        const total = res.results?.length || 0;
        setLogoDownloadStatus(`Successfully downloaded ${successes}/${total} logos! OBS synced.`);
      }
    } catch (err: any) {
      setLogoDownloadStatus(`Error: ${err.message}`);
    } finally {
      setIsDownloadingLogos(false);
      setTimeout(() => setLogoDownloadStatus(null), 5000);
    }
  };

  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };



  if (tournaments.length === 0) {
    return (
      <div className="glass-card py-24 text-center border border-zinc-800 rounded-xl">
        <Tv className="h-16 w-16 text-zinc-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold uppercase text-white mb-2 tracking-widest">No Tournaments Found</h2>
        <p className="text-zinc-500 font-sans text-sm">Please create a tournament in order to use OBS Stream Overlays.</p>
      </div>
    );
  }

  // Calculate dynamic heights or settings
  const verifiedTeams = selectedTournament?.tournament_teams?.filter(t => t.payment_status === "verified") || [];
  const teamCount = verifiedTeams.length;
  const inGameHeight = 40 + 32 + (teamCount > 0 ? teamCount * 40 : 16 * 40);

  const handleOverlayBgChange = (overlayId: string, newBg: string) => {
    if (!selectedTournament) return;

    const currentBgs = selectedTournament.point_system?.overlay_backgrounds || {};
    const updatedBgs = { ...currentBgs, [overlayId]: newBg };

    const updatedPointSystem = {
      ...(selectedTournament.point_system || {}),
      overlay_backgrounds: updatedBgs
    };

    setTournaments(prev => prev.map(t => {
      if (t.id === selectedTournament.id) {
        return { ...t, point_system: updatedPointSystem };
      }
      return t;
    }));

    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        channel.send({
          type: 'broadcast',
          event: 'update_data',
          payload: { slug: selectedTournament.slug }
        }).then(() => {
          setTimeout(() => supabase.removeChannel(channel), 1000);
        });
      }
    });

    startTransition(async () => {
      await updateTournamentPointSystem(selectedTournament.slug, {
        overlay_backgrounds: updatedBgs
      });
    });
  };

  const getBgForType = (typeId: string) => {
    const overlayBgMap = selectedTournament?.point_system?.overlay_backgrounds || {};
    return overlayBgMap[typeId] || bgStyle || "transparent";
  };

  // Group and sort tournaments into active and completed
  const processedTournaments = useMemo(() => {
    let result = [...tournaments];

    if (sidebarSearch.trim()) {
      const q = sidebarSearch.toLowerCase().trim();
      result = result.filter(t => {
        const orgName = (Array.isArray(t.organizations) ? t.organizations[0]?.name : t.organizations?.name) || "";
        return t.name.toLowerCase().includes(q) || t.game.toLowerCase().includes(q) || orgName.toLowerCase().includes(q);
      });
    }

    result.sort((a, b) => {
      if (sidebarSort === "name_asc") {
        return a.name.localeCompare(b.name);
      }
      if (sidebarSort === "org_first") {
        const aHasOrg = !!(a.org_id || (Array.isArray(a.organizations) ? a.organizations[0] : a.organizations));
        const bHasOrg = !!(b.org_id || (Array.isArray(b.organizations) ? b.organizations[0] : b.organizations));
        if (aHasOrg !== bHasOrg) return aHasOrg ? -1 : 1;
      }
      if (sidebarSort === "oldest") {
        return a.id.localeCompare(b.id);
      }
      return 0;
    });

    return result;
  }, [tournaments, sidebarSearch, sidebarSort]);

  const activeTournaments = processedTournaments.filter(t => t.status !== "completed");
  const completedTournaments = processedTournaments.filter(t => t.status === "completed");

  // Overlay lists details
  const getOverlays = (slug: string) => [
    {
      id: "leaderboard",
      name: "Leaderboard Standings",
      description: "Displays the standings (Overall or Round-specific) with match details and points breakdown.",
      url: `${origin}/overlay/${slug}?type=leaderboard&bg=${getBgForType('leaderboard')}`,
      dimensions: "2560 x 1600",
      icon: Trophy
    },
    {
      id: "top-fraggers",
      name: "Top Fraggers",
      description: "Highlights individual players with the highest kill counts across matches.",
      url: `${origin}/overlay/${slug}?type=top-fraggers&bg=${getBgForType('top-fraggers')}`,
      dimensions: "2560 x 1600",
      icon: Flame
    },
    {
      id: "in-game",
      name: "In-Game Sidebar",
      description: "Compact sidebar leaderboard designed to sit on the right side of the screen during live matches.",
      url: `${origin}/overlay/${slug}?type=in-game&bg=${getBgForType('in-game')}`,
      dimensions: `480 x ${inGameHeight}`,
      icon: Layers
    },
    {
      id: "winners",
      name: "Winners Podium",
      description: "A premium 3D podium visual showcase representing the top 3 teams when the tournament ends.",
      url: `${origin}/overlay/${slug}?type=winners&bg=${getBgForType('winners')}`,
      dimensions: "2560 x 1600",
      icon: Play
    },
    {
      id: "fullscreen",
      name: "Intermission / Match Setup",
      description: "Beautiful animated screen to use during break intervals or waiting for teams to join.",
      url: `${origin}/overlay/${slug}?type=fullscreen&bg=${getBgForType('fullscreen')}`,
      dimensions: "2560 x 1600",
      icon: Sliders
    },
    {
      id: "countdown",
      name: "Countdown Timer",
      description: "Adjustable pre-show timer screen to build anticipation before match-start.",
      url: `${origin}/overlay/${slug}?type=countdown&minutes=5&bg=${getBgForType('countdown')}`,
      dimensions: "2560 x 1600",
      icon: Clock
    },
    {
      id: "stream-start",
      name: "Stream Start / Intro",
      description: "A highly animated stream start screen with a live countdown timer and competing squads list.",
      url: `${origin}/overlay/${slug}?type=stream-start&bg=${getBgForType('stream-start')}`,
      dimensions: "2560 x 1600",
      icon: Play
    },
    {
      id: "stream-end",
      name: "Stream End / Thank You",
      description: "A highly animated stream end screen with a tournament statistics recap, top team, MVP, and social channels.",
      url: `${origin}/overlay/${slug}?type=stream-end&bg=${getBgForType('stream-end')}`,
      dimensions: "2560 x 1600",
      icon: Tv
    },
    {
      id: "points-updating",
      name: "Points Are Updating",
      description: "Dedicated broadcast screen displaying an animated message that match points & standings are calculating.",
      url: `${origin}/overlay/${slug}?type=points-updating&bg=${getBgForType('points-updating')}`,
      dimensions: "2560 x 1600",
      icon: RefreshCw
    },
    {
      id: "team-elimination",
      name: "Team Elimination Alert",
      description: "Dedicated overlay screen triggering animated GSAP team elimination banners when a team's players are eliminated.",
      url: `${origin}/overlay/${slug}?type=team-elimination`,
      dimensions: "2560 x 1600",
      icon: ShieldAlert
    },
    {
      id: "map-schedule",
      name: "Map Schedule & Rotation",
      description: "Displays the day's match list, official game maps, live status indicators, and match winners.",
      url: `${origin}/overlay/${slug}?type=map-schedule&bg=${getBgForType('map-schedule')}`,
      dimensions: "2560 x 1600",
      icon: Calendar
    },
    {
      id: "background",
      name: "Animated Background Only",
      description: "Full-screen standalone animated background powered by GSAP and Framer Motion with zero text overlays.",
      url: `${origin}/overlay/${slug}?type=background&bg=${getBgForType('background')}`,
      dimensions: "2560 x 1600",
      icon: Image
    }
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
      {/* LEFT SIDEBAR: Tournaments Selector */}
      <div className="xl:col-span-4 flex flex-col gap-6">
        <div className="bg-zinc-950/80 border border-zinc-900 rounded-xl p-5">
          <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 mb-3 flex items-center gap-2">
            <Radio className="h-4 w-4 text-brand animate-pulse" />
            Select Tournament
          </h2>

          {/* Search & Sort Controls */}
          <div className="flex flex-col gap-2 mb-4">
            <input
              type="text"
              placeholder="Search tournaments..."
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand font-sans"
            />
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Sort</span>
              <select
                value={sidebarSort}
                onChange={(e) => setSidebarSort(e.target.value as any)}
                className="bg-zinc-900 border border-zinc-800 text-zinc-300 text-[10px] font-bold uppercase tracking-wider rounded px-2 py-1 focus:outline-none focus:border-brand"
              >
                <option value="newest">Newest First</option>
                <option value="name_asc">Name (A-Z)</option>
                {!isOrgAdmin && <option value="org_first">External Orgs First</option>}
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>

          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
            {activeTournaments.length > 0 && (
              <div>
                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-2">Active / Live</p>
                <div className="space-y-2">
                  {activeTournaments.map(t => (
                    <button
                      key={t.id}
                      onClick={() => setSelectedId(t.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-all flex items-center justify-between ${
                        selectedId === t.id
                          ? "bg-zinc-900 border-brand/50 text-white shadow-[0_0_12px_rgba(230,0,40,0.1)]"
                          : "bg-zinc-900/30 border-zinc-900/60 hover:bg-zinc-900/50 hover:border-zinc-800 text-zinc-400"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <h4 className="font-bold text-sm truncate uppercase tracking-wider flex items-center gap-1.5">
                          <span className="truncate">{t.name}</span>
                          {(Array.isArray(t.organizations) ? t.organizations[0]?.name : t.organizations?.name) && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                              {Array.isArray(t.organizations) ? t.organizations[0]?.name : t.organizations?.name}
                            </span>
                          )}
                        </h4>
                        <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-semibold">
                          {t.game} • {t.tournament_teams?.filter(team => team.payment_status === "verified").length || 0} teams
                        </span>
                      </div>
                      <ChevronRight className={`h-4 w-4 shrink-0 transition-transform ${selectedId === t.id ? "text-brand transform translate-x-1" : "text-zinc-600"}`} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {completedTournaments.length > 0 && (
              <div className="mt-6">
                <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider mb-2">Completed</p>
                <div className="space-y-2">
                  {completedTournaments.map(t => (
                    <button
                      key={t.id}
                      onClick={() => setSelectedId(t.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-all flex items-center justify-between ${
                        selectedId === t.id
                          ? "bg-zinc-900 border-brand/50 text-white"
                          : "bg-zinc-900/30 border-zinc-900/60 hover:bg-zinc-900/50 hover:border-zinc-800 text-zinc-500"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <h4 className="font-bold text-sm truncate uppercase tracking-wider flex items-center gap-1.5">
                          <span className="truncate">{t.name}</span>
                          {(Array.isArray(t.organizations) ? t.organizations[0]?.name : t.organizations?.name) && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                              {Array.isArray(t.organizations) ? t.organizations[0]?.name : t.organizations?.name}
                            </span>
                          )}
                        </h4>
                        <span className="text-[10px] text-zinc-600 uppercase tracking-widest font-semibold">
                          Completed
                        </span>
                      </div>
                      <ChevronRight className={`h-4 w-4 shrink-0 transition-transform ${selectedId === t.id ? "text-brand" : "text-zinc-700"}`} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT CONTENT: Control panel for selected tournament */}
      <div className="xl:col-span-8 flex flex-col gap-6">
        {selectedTournament ? (
          <>
            {/* Live Controller Dashboard Status */}
            <div className="glass-card p-6 border border-zinc-800 rounded-xl">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 border-b border-zinc-900 pb-5">
                <div>
                  <span className="text-xs text-brand font-bold uppercase tracking-widest">{selectedTournament.game} Operations</span>
                  <h2 className="text-2xl font-bold uppercase text-white tracking-wide mt-1">{selectedTournament.name}</h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-red-950/40 border border-red-900/50 text-red-500 rounded-lg text-xs font-mono font-bold tracking-wider uppercase animate-pulse">
                    <span className="h-2 w-2 bg-red-500 rounded-full"></span>
                    OBS BROADCAST LIVE
                  </div>

                  <button
                    onClick={handleDownloadLogos}
                    disabled={isDownloadingLogos}
                    className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-white rounded-lg text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-50"
                  >
                    <Download className={`h-3.5 w-3.5 ${isDownloadingLogos ? "animate-bounce text-brand" : ""}`} />
                    {isDownloadingLogos ? "Downloading..." : "Fetch Team Logos"}
                  </button>

                  <button
                    onClick={handleForceSync}
                    disabled={isSyncing}
                    className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-white rounded-lg text-xs font-bold uppercase tracking-widest transition-all disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin text-brand" : ""}`} />
                    {isSyncing ? "Syncing..." : "Force Sync OBS"}
                  </button>
                </div>
              </div>

              {logoDownloadStatus && (
                <div className="mb-6 p-4 bg-brand/10 border border-brand/20 text-brand rounded-lg text-xs font-mono flex items-center gap-2">
                  <span className="h-2 w-2 bg-brand rounded-full animate-ping"></span>
                  {logoDownloadStatus}
                </div>
              )}

              {/* Status and Active Round display */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-zinc-950 p-4 border border-zinc-900 rounded-lg flex flex-col">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold font-sans">Active Broadcast Round</span>
                  <span className="text-xl font-bold text-white uppercase tracking-wider mt-2 font-heading">
                    {currentRound === "Overall" ? "Overall Standings" : currentRound}
                  </span>
                </div>

                <div className="bg-zinc-950 p-4 border border-zinc-900 rounded-lg flex flex-col">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold font-sans">Total Matches</span>
                  <span className="text-xl font-bold text-zinc-300 uppercase tracking-wider mt-2 font-heading">
                    {selectedTournament.tournament_matches?.length || 0} Rounds
                  </span>
                </div>

                <div className="bg-zinc-950 p-4 border border-zinc-900 rounded-lg flex flex-col">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold font-sans">Teams Registered</span>
                  <span className="text-xl font-bold text-zinc-300 uppercase tracking-wider mt-2 font-heading">
                    {teamCount} Teams
                  </span>
                </div>
              </div>

              {/* Broadcast Round & Match Selector Dropdown Menu */}
              <div className="p-5 bg-zinc-950/80 border border-zinc-900 rounded-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="text-xs text-white uppercase tracking-wider font-bold block">
                      Active Broadcast Match / Round
                    </label>
                    <p className="text-[11px] text-zinc-400 font-sans mt-0.5">
                      Changing this dropdown immediately updates all connected OBS Browser Sources in real-time.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold">Currently Active:</span>
                    <span className="px-2.5 py-1 rounded bg-brand/10 border border-brand/30 text-brand text-xs font-mono font-bold">
                      {currentRound === "Overall" ? "Overall Standings" : currentRound}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  {selectedTournament.is_multiple_days && (
                    <div className="sm:col-span-4">
                      <label className="block text-[10px] text-zinc-500 uppercase tracking-widest font-bold mb-1.5">
                        Filter By Day
                      </label>
                      <select
                        value={filterDay}
                        onChange={(e) => setFilterDay(e.target.value)}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-brand font-sans"
                      >
                        <option value="all">All Days</option>
                        {uniqueDays.map((dayNum) => (
                          <option key={dayNum} value={String(dayNum)}>
                            Day {dayNum}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className={selectedTournament.is_multiple_days ? "sm:col-span-8" : "sm:col-span-12"}>
                    <label className="block text-[10px] text-zinc-500 uppercase tracking-widest font-bold mb-1.5">
                      Select Match / Standings View
                    </label>
                    <select
                      value={currentRound}
                      onChange={(e) => handleRoundChange(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-brand font-mono font-bold cursor-pointer hover:border-zinc-700 transition-colors"
                    >
                      <optgroup label="Overall Standings">
                        <option value="Overall">🏆 Overall Standings (All Days & Matches)</option>
                        {selectedTournament.is_multiple_days && filterDay !== "all" && (
                          <option value={`Overall - Day ${filterDay}`}>
                            📅 Overall Standings (Day {filterDay} Only)
                          </option>
                        )}
                        {selectedTournament.is_multiple_days && filterDay === "all" && uniqueDays.map(d => (
                          <option key={`day-${d}`} value={`Overall - Day ${d}`}>
                            📅 Overall Standings (Day {d})
                          </option>
                        ))}
                      </optgroup>

                      {filteredMatchesForSelector.length > 0 && (
                        <optgroup label="Individual Match Rounds">
                          {filteredMatchesForSelector.map((m) => (
                            <option key={m.id} value={m.round_name}>
                              🎮 {m.round_name} {m.map_name ? `(${m.map_name})` : ""} {m.match_day ? `[Day ${m.match_day}]` : ""}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                </div>

                {isPending && (
                  <p className="text-[10px] text-brand/90 animate-pulse uppercase tracking-wider font-bold font-mono">
                    Broadcasting live update to OBS stream overlays...
                  </p>
                )}
              </div>
            </div>

            {/* Customizer Panel */}
            <div className="glass-card p-6 border border-zinc-800 rounded-xl">
              {/* Background style customizer */}
              <div>
                <label className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold mb-3 block">
                  OBS Overlay Background Style
                </label>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  {[
                    { id: "transparent", label: "Transparent", desc: "For OBS live video overlays" },
                    { id: "blurred", label: "Glassmorphism", desc: "Frosted texturized backdrop" },
                    { id: "animated", label: "3D Cyber Grid", desc: "Endless 3D grid & energy rings" },
                    { id: "solid-animated", label: "Solid Animated BG", desc: "100% solid gaming backdrop with 3D energy particles" }
                  ].map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setBgStyle(style.id)}
                      className={`p-3 rounded-lg border text-left flex flex-col justify-between transition-all ${
                        bgStyle === style.id
                          ? "bg-zinc-900 border-brand text-white"
                          : "bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-800"
                      }`}
                    >
                      <span className="text-xs font-bold uppercase tracking-wider block">{style.label}</span>
                      <span className="text-[9px] text-zinc-500 mt-1 block leading-tight">{style.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme customizer */}
              <div className="mt-8 pt-8 border-t border-zinc-850">
                <label className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold mb-3 block">
                  OBS Overlay Color Theme (Syncs real-time to active overlays)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    { id: "red", label: "Crimson Red", color: "#E60028" },
                    { id: "blue", label: "Electric Blue", color: "#0066FF" },
                    { id: "gold", label: "Golden Amber", color: "#FFB300" },
                    { id: "green", label: "Emerald Green", color: "#10B981" },
                    { id: "purple", label: "Cyber Purple", color: "#8B5CF6" },
                    { id: "orange", label: "Flame Orange", color: "#F97316" },
                    { id: "pink", label: "Hot Pink", color: "#EC4899" },
                    { id: "cyan", label: "Neon Cyan", color: "#06B6D4" },
                    { id: "lime", label: "Lime Mint", color: "#84CC16" },
                    { id: "silver", label: "Metallic Silver", color: "#94A3B8" }
                  ].map((themeOpt) => {
                    const activeTheme = selectedTournament?.point_system?.overlay_theme || "red";
                    const isActive = activeTheme === themeOpt.id;
                    return (
                      <button
                        key={themeOpt.id}
                        onClick={() => handleThemeChange(themeOpt.id)}
                        className={`p-3 rounded-lg border text-center flex flex-col items-center justify-center gap-2 transition-all ${
                          isActive
                            ? "bg-zinc-900 border-brand text-white font-extrabold"
                            : "bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-850 hover:border-zinc-800"
                        }`}
                      >
                        <div className="h-5 w-5 rounded-full border border-white/10" style={{ backgroundColor: themeOpt.color }} />
                        <span className="text-[10px] uppercase tracking-wider block mt-1">{themeOpt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Row Transition Style customizer */}
              <div className="mt-8 pt-8 border-t border-zinc-850">
                <label className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold mb-3 block">
                  OBS Row Transition Animation Style (Syncs real-time)
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { id: "slide", label: "Slide Re-arrange", desc: "Smooth layout sliding animation (GSAP Flip)" },
                    { id: "flip", label: "3D Card Flip", desc: "Horizontal 3D rotation flip on X-axis" }
                  ].map((styleOpt) => {
                    const activeTransition = selectedTournament?.point_system?.overlay_transition || "slide";
                    const isActive = activeTransition === styleOpt.id;
                    return (
                      <button
                        key={styleOpt.id}
                        type="button"
                        onClick={() => handleTransitionChange(styleOpt.id)}
                        className={`p-3 rounded-lg border text-left flex flex-col justify-between transition-all ${
                          isActive
                            ? "bg-zinc-900 border-brand text-white font-extrabold"
                            : "bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-850 hover:border-zinc-800"
                        }`}
                      >
                        <span className="text-xs font-bold uppercase tracking-wider block">{styleOpt.label}</span>
                        <span className="text-[9px] text-zinc-500 mt-1 block leading-tight">{styleOpt.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Team Elimination Overlay Controls */}
              <div className="mt-8 pt-8 border-t border-zinc-850">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <label className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold block">
                      Team Elimination Alert Overlay Controls
                    </label>
                    <p className="text-[11px] text-zinc-500 font-sans mt-0.5">
                      Configure entrance direction, docking style, hold duration, and trigger live test banners on OBS.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleTriggerTestElimination}
                    className="flex items-center gap-2 px-4 py-2 bg-red-950/70 hover:bg-red-900 border border-red-800/80 hover:border-red-600 text-red-300 hover:text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all shadow-[0_0_15px_rgba(239,68,68,0.2)]"
                  >
                    <Skull className="h-4 w-4 animate-bounce text-red-400" />
                    <span>Trigger Test Elimination</span>
                  </button>
                </div>

                {/* Position & Docking Mode Selector */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 mt-4">
                  {[
                    { id: "left-docked", label: "Left (Docked)", desc: "Enters from left, sits at left margin" },
                    { id: "left-sweep", label: "Left (Center Sweep)", desc: "Sweeps from left to screen center" },
                    { id: "right-docked", label: "Right (Docked)", desc: "Enters from right, sits at right margin" },
                    { id: "right-sweep", label: "Right (Center Sweep)", desc: "Sweeps from right to screen center" },
                    { id: "top-docked", label: "Top (Docked)", desc: "Drops from top, sits at top margin" },
                    { id: "top-sweep", label: "Top (Center Sweep)", desc: "Drops from top to screen center" },
                    { id: "bottom-docked", label: "Bottom (Docked)", desc: "Slides from bottom, sits at bottom margin" },
                    { id: "bottom-sweep", label: "Bottom (Center Sweep)", desc: "Slides from bottom to screen center" },
                    { id: "center", label: "Center Pop", desc: "3D pop-up in exact screen center" }
                  ].map((posOpt) => {
                    const activePos = selectedTournament?.point_system?.elimination_position || "center";
                    const isActive = activePos === posOpt.id;
                    return (
                      <button
                        key={posOpt.id}
                        type="button"
                        onClick={() => handleElimPositionChange(posOpt.id)}
                        className={`p-3 rounded-lg border text-left flex flex-col justify-between transition-all ${
                          isActive
                            ? "bg-red-950/40 border-red-600 text-white font-extrabold shadow-[0_0_12px_rgba(239,68,68,0.2)]"
                            : "bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-800"
                        }`}
                      >
                        <span className="text-xs font-bold uppercase tracking-wider block">{posOpt.label}</span>
                        <span className="text-[9px] text-zinc-500 mt-1 block leading-tight">{posOpt.desc}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Hold Duration Selector */}
                <div className="mt-5 flex items-center gap-4 bg-zinc-950 p-3.5 rounded-lg border border-zinc-900">
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Card Display Duration:</span>
                  <div className="flex items-center gap-2 flex-1">
                    {[3, 5, 8, 10, 15].map((durSec) => {
                      const activeDur = selectedTournament?.point_system?.elimination_duration || 5;
                      const isActive = Number(activeDur) === durSec;
                      return (
                        <button
                          key={durSec}
                          type="button"
                          onClick={() => handleElimDurationChange(durSec)}
                          className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-all border ${
                            isActive
                              ? "bg-brand/20 border-brand text-brand font-extrabold"
                              : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
                          }`}
                        >
                          {durSec} Seconds
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>



            {/* SINGLE MASTER OBS LINK & REMOTE AUTO-CYCLE CONTROL PANEL */}
            <div className="glass-card p-6 border border-zinc-800 rounded-xl bg-gradient-to-b from-zinc-950 via-zinc-950 to-black">
              <div className="flex items-center justify-between border-b border-zinc-900 pb-4 mb-5">
                <div>
                  <span className="text-[10px] text-brand font-black uppercase tracking-widest block font-mono">Unified OBS Integration</span>
                  <h3 className="text-xl font-bold uppercase text-white tracking-wide mt-0.5 flex items-center gap-2">
                    <Tv className="h-5 w-5 text-brand" /> Master OBS Browser Source URL
                  </h3>
                </div>
                <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-full font-bold uppercase flex items-center gap-1.5">
                  <span className="h-2 w-2 bg-emerald-400 rounded-full animate-ping"></span>
                  Single Universal Link
                </span>
              </div>

              {/* Single Master URL Box */}
              <div className="mb-6 bg-black/80 p-4 rounded-xl border border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold font-mono">Master Dynamic OBS Source URL (Swaps screens remotely)</span>
                  <span className="text-sm font-mono text-white truncate mt-1">
                    {origin}/overlay/{selectedTournament.slug}?type=master&bg={bgStyle}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0 w-full md:w-auto">
                  <button
                    onClick={() => copyToClipboard('master-obs-link', `${origin}/overlay/${selectedTournament.slug}?type=master&bg=${bgStyle}`)}
                    className="flex-1 md:flex-none px-4 py-2.5 bg-brand hover:bg-brand-dark text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Copy className="h-4 w-4" />
                    {copiedId === 'master-obs-link' ? 'Copied to Clipboard!' : 'Copy Master Link'}
                  </button>

                  <a
                    href={`${origin}/overlay/${selectedTournament.slug}?type=master&bg=${bgStyle}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 rounded-lg transition-all"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </div>

              {/* Cycle Mode Remote Controls */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold flex items-center gap-2">
                    <RefreshCw className="h-3.5 w-3.5 text-brand" /> Select Active OBS Cycle Mode (Changes OBS Live Remotely)
                  </label>
                  <span className="text-[10px] text-zinc-500 font-mono">
                    Current Mode: <strong className="text-brand uppercase">{selectedTournament?.point_system?.auto_cycle?.mode || "Off (Manual)"}</strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-6">
                  {/* Option 0: Manual Control (Off) */}
                  <button
                    onClick={() => handleAutoCycleModeChange("off")}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      (!selectedTournament?.point_system?.auto_cycle?.mode || selectedTournament?.point_system?.auto_cycle?.mode === "off")
                        ? "bg-zinc-900 border-brand text-white font-extrabold shadow-[0_0_15px_rgba(230,0,40,0.15)]"
                        : "bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-800"
                    }`}
                  >
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider block">Off (Manual)</span>
                      <p className="text-[9px] text-zinc-500 mt-1 leading-relaxed">
                        Control OBS overlays manually from the round selector buttons above.
                      </p>
                    </div>
                  </button>

                  {/* Option 1: Mode A (Cycle Rounds) */}
                  <button
                    onClick={() => handleAutoCycleModeChange("rounds")}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      selectedTournament?.point_system?.auto_cycle?.mode === "rounds"
                        ? "bg-zinc-900 border-brand text-white font-extrabold shadow-[0_0_15px_rgba(230,0,40,0.15)]"
                        : "bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-800"
                    }`}
                  >
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider block">Mode A: Cycle Rounds</span>
                      <p className="text-[9px] text-zinc-500 mt-1 leading-relaxed">
                        Cycles rounds (Match 1 ➔ Match 2 ➔ ... ➔ Overall) for active screen.
                      </p>
                    </div>
                  </button>

                  {/* Option 2: Mode B (Cycle All Screens) */}
                  <button
                    onClick={() => handleAutoCycleModeChange("screens")}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      selectedTournament?.point_system?.auto_cycle?.mode === "screens"
                        ? "bg-zinc-900 border-brand text-white font-extrabold shadow-[0_0_15px_rgba(230,0,40,0.15)]"
                        : "bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-800"
                    }`}
                  >
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider block">Mode B: Cycle Screens</span>
                      <p className="text-[9px] text-zinc-500 mt-1 leading-relaxed">
                        Cycles all screens (Leaderboard ➔ MVP ➔ Winners ➔ Map Schedule) for active round.
                      </p>
                    </div>
                  </button>

                  {/* Option 3: Mode C (Selected Round Leaderboard + MVP + Winner ONLY) */}
                  <button
                    onClick={() => handleAutoCycleModeChange("selected_round_cycle")}
                    className={`p-4 rounded-xl border text-left flex flex-col justify-between transition-all ${
                      (selectedTournament?.point_system?.auto_cycle?.mode === "selected_round_cycle" || selectedTournament?.point_system?.auto_cycle?.mode === "mode_c")
                        ? "bg-zinc-900 border-brand text-white font-extrabold shadow-[0_0_15px_rgba(230,0,40,0.15)]"
                        : "bg-zinc-950 border-zinc-900 text-zinc-400 hover:border-zinc-800"
                    }`}
                  >
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider block">Mode C: Selected Round Cycle</span>
                      <p className="text-[9px] text-zinc-500 mt-1 leading-relaxed">
                        Cycles ONLY Leaderboard ➔ MVP ➔ Winner for selected round.
                      </p>
                    </div>
                  </button>
                </div>

                {/* Speed Selector */}
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-zinc-950 border border-zinc-900 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Clock className="h-4 w-4 text-brand" />
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">Rotation Speed / Interval:</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[5, 8, 10, 15, 20].map((sec) => {
                      const activeInterval = selectedTournament?.point_system?.auto_cycle?.interval || 8;
                      const isActive = activeInterval === sec;
                      return (
                        <button
                          key={sec}
                          onClick={() => handleAutoCycleModeChange(selectedTournament?.point_system?.auto_cycle?.mode || "selected_round_cycle", sec)}
                          className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase border transition-all ${
                            isActive
                              ? "bg-brand text-white border-brand shadow-sm font-extrabold"
                              : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white"
                          }`}
                        >
                          {sec}s
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* OBS SOURCES CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {getOverlays(selectedTournament.slug).map((ov) => {
                const OvIcon = ov.icon;
                return (
                  <div key={ov.id} className="glass-card p-5 border border-zinc-800 hover:border-zinc-800 rounded-xl flex flex-col justify-between group transition-all">
                    <div>
                      <div className="flex justify-between items-start gap-2 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-brand/10 text-brand rounded-lg">
                            <OvIcon className="h-5 w-5" />
                          </div>
                          <div>
                            <h3 className="font-bold text-white text-sm tracking-wide uppercase">{ov.name}</h3>
                            <span className="text-[9px] text-zinc-500 font-mono uppercase tracking-wider block mt-0.5">
                              Suggested: {ov.dimensions}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-zinc-400 font-sans leading-relaxed mb-4">
                        {ov.description}
                      </p>
                    </div>

                    <div className="mb-4 pt-3 border-t border-zinc-850 flex flex-col gap-1.5">
                      <span className="text-[10px] text-zinc-400 uppercase tracking-widest font-bold">
                        Background Style for this overlay:
                      </span>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { id: "transparent", label: "Transparent" },
                          { id: "blurred", label: "Glass" },
                          { id: "animated", label: "3D Grid" },
                          { id: "solid-animated", label: "Solid BG" }
                        ].map((bgOpt) => {
                          const activeBg = getBgForType(ov.id);
                          const isActive = activeBg === bgOpt.id;
                          return (
                            <button
                              key={bgOpt.id}
                              type="button"
                              onClick={() => handleOverlayBgChange(ov.id, bgOpt.id)}
                              className={`py-1.5 px-1 rounded text-[9px] font-bold uppercase tracking-wider transition-all truncate border text-center ${
                                isActive
                                  ? "bg-brand/20 text-brand border-brand font-extrabold shadow-sm"
                                  : "bg-zinc-900/60 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
                              }`}
                            >
                              {bgOpt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => copyToClipboard(ov.id, ov.url)}
                        className={`flex-1 flex items-center justify-center gap-2 p-2 rounded text-xs font-bold uppercase tracking-wider border transition-all ${
                          copiedId === ov.id 
                            ? "bg-green-500/10 border-green-500 text-green-500" 
                            : "bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800 hover:border-zinc-700"
                        }`}
                      >
                        {copiedId === ov.id ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Copied URL
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy Link
                          </>
                        )}
                      </button>

                      <a
                        href={ov.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 hover:border-zinc-700 rounded transition-all flex items-center justify-center"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="glass-card py-24 text-center border border-zinc-800 rounded-xl">
            <ShieldAlert className="h-16 w-16 text-zinc-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold uppercase text-white mb-2 tracking-widest">No Selection</h2>
            <p className="text-zinc-500 font-sans text-sm">Please select a tournament from the sidebar.</p>
          </div>
        )}
      </div>
    </div>
  );
}
