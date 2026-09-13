"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search,
  User,
  Users,
  X,
  Check,
  Trophy,
  Loader2,
  Sparkles,
  Phone,
  Mail,
  Edit3,
  Shield,
  ExternalLink,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface AdminUserSearchAccount {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  createdAt?: string;
}

export interface AdminUserSearchTeam {
  id: string;
  userId: string;
  teamName: string;
  captainName: string;
  whatsapp: string;
  logoUrl: string | null;
  tournamentId: string;
  tournamentName: string;
  createdAt: string;
  userEmail: string;
  userFullName: string;
  players: { player_name: string }[];
  substituteName: string;
}

interface AdminUserSearchProps {
  currentUserId: string;
  currentUserEmail?: string;
  orgSlug?: string | null;
  orgName?: string | null;
  targetUserId: string;
  onChangeTargetUserId: (id: string) => void;
  onSelectTeam: (team: AdminUserSearchTeam) => void;
  onClearSelection: () => void;
}

export function AdminUserSearch({
  currentUserId,
  currentUserEmail,
  orgSlug,
  orgName,
  targetUserId,
  onChangeTargetUserId,
  onSelectTeam,
  onClearSelection,
}: AdminUserSearchProps) {
  const [mode, setMode] = useState<"account" | "team">("account");
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [accounts, setAccounts] = useState<AdminUserSearchAccount[]>([]);
  const [teams, setTeams] = useState<AdminUserSearchTeam[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<AdminUserSearchAccount | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<AdminUserSearchTeam | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [manualMode, setManualMode] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch search results
  const performSearch = useCallback(
    async (searchQuery: string, searchMode: "account" | "team") => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          q: searchQuery.trim(),
          mode: searchMode,
        });
        if (orgSlug) {
          params.set("orgSlug", orgSlug);
        }

        const res = await fetch(`/api/admin/search-users?${params.toString()}`);
        if (!res.ok) {
          throw new Error("Search failed");
        }
        const data = await res.json();
        if (searchMode === "account") {
          setAccounts(data.results || []);
        } else {
          setTeams(data.results || []);
        }
        setActiveIndex(-1);
      } catch (err) {
        console.error("Admin user search error:", err);
      } finally {
        setIsLoading(false);
      }
    },
    [orgSlug]
  );

  // Trigger search with debounce
  useEffect(() => {
    if (manualMode) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      performSearch(query, mode);
    }, 280);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, mode, manualMode, performSearch]);

  const handleSelectAccount = (account: AdminUserSearchAccount) => {
    setSelectedAccount(account);
    setSelectedTeam(null);
    onChangeTargetUserId(account.id);
    setIsOpen(false);
    setQuery("");
  };

  const handleSelectTeam = (team: AdminUserSearchTeam) => {
    setSelectedTeam(team);
    setSelectedAccount(null);
    onChangeTargetUserId(team.userId);
    onSelectTeam(team);
    setIsOpen(false);
    setQuery("");
  };

  const handleClear = () => {
    setSelectedAccount(null);
    setSelectedTeam(null);
    onChangeTargetUserId("");
    onClearSelection();
    setQuery("");
    inputRef.current?.focus();
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const listLength = mode === "account" ? accounts.length : teams.length;

    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setIsOpen(true);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev < listLength - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : listLength - 1));
    } else if (e.key === "Enter") {
      if (isOpen && activeIndex >= 0 && activeIndex < listLength) {
        e.preventDefault();
        if (mode === "account") {
          handleSelectAccount(accounts[activeIndex]);
        } else {
          handleSelectTeam(teams[activeIndex]);
        }
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div className="space-y-3" ref={containerRef}>
      {/* Search Mode Switcher & Manual Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/80 pb-2.5">
        <div className="inline-flex rounded-lg bg-zinc-950 p-1 border border-zinc-800">
          <button
            type="button"
            onClick={() => {
              setMode("account");
              setManualMode(false);
              setIsOpen(true);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              !manualMode && mode === "account"
                ? "bg-brand text-white shadow-sm font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>By Google Account</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("team");
              setManualMode(false);
              setIsOpen(true);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              !manualMode && mode === "team"
                ? "bg-brand text-white shadow-sm font-semibold"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>By Registered Team</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setManualMode(!manualMode);
            setIsOpen(false);
          }}
          className="text-[11px] font-mono text-zinc-400 hover:text-brand flex items-center gap-1 transition-colors px-2 py-1 rounded border border-transparent hover:border-zinc-800"
        >
          <Edit3 className="h-3 w-3" />
          <span>{manualMode ? "Switch to Search" : "Manual UUID/Email"}</span>
        </button>
      </div>

      {/* Manual Input Fallback Mode */}
      {manualMode ? (
        <div className="space-y-1.5">
          <Input
            id="custom_user_id_manual"
            placeholder="e.g. user@gmail.com or UUID (3a9f4...)"
            value={targetUserId}
            onChange={(e) => onChangeTargetUserId(e.target.value)}
            className="font-mono bg-zinc-950 border-zinc-800 text-white placeholder-zinc-700 focus:border-brand/50 text-xs"
          />
          <p className="text-[11px] text-zinc-500">
            Manual entry mode active. Enter user UUID or email. Leave empty to register as yourself.
          </p>
        </div>
      ) : (
        <>
          {/* Active Selection Display Banner */}
          {(selectedAccount || selectedTeam || (targetUserId && !query)) && (
            <div className="rounded-xl border border-brand/40 bg-zinc-900/90 p-3 shadow-lg relative animate-fade-in-up">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {selectedAccount ? (
                    <div className="relative">
                      {selectedAccount.avatarUrl ? (
                        <img
                          src={selectedAccount.avatarUrl}
                          alt={selectedAccount.fullName}
                          className="h-10 w-10 rounded-full border border-brand/50 object-cover"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-brand/20 border border-brand/50 text-brand flex items-center justify-center font-bold text-sm">
                          {selectedAccount.fullName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="absolute -bottom-1 -right-1 bg-brand text-white rounded-full p-0.5">
                        <Check className="h-2.5 w-2.5" />
                      </div>
                    </div>
                  ) : selectedTeam ? (
                    <div className="relative">
                      {selectedTeam.logoUrl ? (
                        <img
                          src={selectedTeam.logoUrl}
                          alt={selectedTeam.teamName}
                          className="h-10 w-10 rounded-lg border border-brand/50 object-cover bg-white"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-zinc-800 border border-brand/40 text-brand flex items-center justify-center font-bold text-sm">
                          <Shield className="h-5 w-5" />
                        </div>
                      )}
                      <div className="absolute -bottom-1 -right-1 bg-brand text-white rounded-full p-0.5">
                        <Sparkles className="h-2.5 w-2.5" />
                      </div>
                    </div>
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-400 flex items-center justify-center">
                      <User className="h-5 w-5" />
                    </div>
                  )}

                  <div>
                    {selectedAccount && (
                      <>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white text-sm">
                            {selectedAccount.fullName}
                          </span>
                          <span className="text-[10px] bg-brand/20 text-brand border border-brand/30 px-1.5 py-0.2 rounded uppercase tracking-wider font-mono">
                            Google Account
                          </span>
                        </div>
                        <div className="text-xs text-zinc-400 font-mono flex items-center gap-2 mt-0.5">
                          <Mail className="h-3 w-3 text-zinc-500" />
                          <span>{selectedAccount.email}</span>
                        </div>
                        <div className="text-[11px] text-zinc-500 font-mono mt-0.5">
                          ID: {selectedAccount.id}
                        </div>
                      </>
                    )}

                    {selectedTeam && (
                      <>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-white text-sm">
                            {selectedTeam.teamName}
                          </span>
                          <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded uppercase tracking-wider font-mono">
                            Auto-filled
                          </span>
                          <span className="text-[10px] bg-zinc-800 text-zinc-300 px-1.5 py-0.2 rounded font-sans flex items-center gap-1">
                            <Trophy className="h-2.5 w-2.5 text-brand" />
                            {selectedTeam.tournamentName}
                          </span>
                        </div>
                        <div className="text-xs text-zinc-400 font-sans flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                          <span>Captain: <strong className="text-zinc-200">{selectedTeam.captainName}</strong></span>
                          <span>WhatsApp: <strong className="text-zinc-200">{selectedTeam.whatsapp}</strong></span>
                          {selectedTeam.userEmail && (
                            <span>Registered By: <strong className="text-brand font-mono">{selectedTeam.userEmail}</strong></span>
                          )}
                        </div>
                        <p className="text-[11px] text-emerald-400/90 mt-1 flex items-center gap-1">
                          <Sparkles className="h-3 w-3 inline" />
                          Roster & details pre-filled. You can modify any fields below before registering.
                        </p>
                      </>
                    )}

                    {!selectedAccount && !selectedTeam && targetUserId && (
                      <>
                        <div className="text-sm font-semibold text-white">Custom Target User</div>
                        <div className="text-xs text-zinc-400 font-mono mt-0.5">
                          Target: {targetUserId}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClear}
                  className="h-7 px-2 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 text-xs font-sans"
                >
                  <X className="h-3.5 w-3.5 mr-1" />
                  Change
                </Button>
              </div>
            </div>
          )}

          {/* Search Input Box */}
          <div className="relative">
            <div className="relative flex items-center">
              <Search className="absolute left-3 h-4 w-4 text-zinc-500 pointer-events-none" />
              <Input
                ref={inputRef}
                type="text"
                placeholder={
                  mode === "account"
                    ? "Search Google accounts by email, name, or ID..."
                    : orgSlug
                    ? `Search teams in ${orgName || orgSlug} by team, captain, or WhatsApp...`
                    : "Search teams by team name, captain, or WhatsApp number..."
                }
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setIsOpen(true);
                }}
                onFocus={() => setIsOpen(true)}
                onKeyDown={handleKeyDown}
                className="pl-9 pr-8 bg-zinc-950 border-zinc-800 text-white placeholder-zinc-600 focus:border-brand/60 text-xs h-10 shadow-inner"
              />
              {isLoading ? (
                <div className="absolute right-3 text-brand animate-spin">
                  <Loader2 className="h-4 w-4" />
                </div>
              ) : query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="absolute right-3 text-zinc-500 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            {/* Scope info label */}
            {mode === "team" && orgSlug && (
              <p className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1 font-sans">
                <Shield className="h-3 w-3 text-brand" />
                Scoped to <span className="text-zinc-300 font-semibold">{orgName || orgSlug}</span> tournaments only.
              </p>
            )}

            {/* Dropdown Results Popover */}
            {isOpen && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950/95 backdrop-blur-md shadow-2xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-100">
                {mode === "account" ? (
                  // Account Mode Results
                  accounts.length > 0 ? (
                    accounts.map((acc, index) => {
                      const isActive = index === activeIndex;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => handleSelectAccount(acc)}
                          className={`w-full text-left p-2.5 rounded-lg flex items-center justify-between gap-3 transition-colors ${
                            isActive
                              ? "bg-brand/20 border border-brand/40 text-white"
                              : "hover:bg-zinc-900 border border-transparent text-zinc-300"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {acc.avatarUrl ? (
                              <img
                                src={acc.avatarUrl}
                                alt={acc.fullName}
                                className="h-8 w-8 rounded-full border border-zinc-700 object-cover flex-shrink-0"
                              />
                            ) : (
                              <div className="h-8 w-8 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 flex items-center justify-center font-bold text-xs flex-shrink-0">
                                {acc.fullName.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0 truncate">
                              <div className="font-semibold text-white text-xs truncate">
                                {acc.fullName}
                              </div>
                              <div className="text-[11px] text-zinc-400 font-mono truncate">
                                {acc.email}
                              </div>
                            </div>
                          </div>
                          <div className="text-[10px] text-zinc-500 font-mono flex-shrink-0 hidden sm:block">
                            {acc.id.slice(0, 8)}...
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="py-6 text-center text-xs text-zinc-500">
                      {isLoading ? "Searching user accounts..." : `No accounts found matching "${query}"`}
                    </div>
                  )
                ) : (
                  // Team Mode Results
                  teams.length > 0 ? (
                    teams.map((team, index) => {
                      const isActive = index === activeIndex;
                      return (
                        <button
                          key={team.id}
                          type="button"
                          onClick={() => handleSelectTeam(team)}
                          className={`w-full text-left p-2.5 rounded-lg flex flex-col gap-1.5 transition-colors border ${
                            isActive
                              ? "bg-brand/15 border-brand/40 text-white"
                              : "hover:bg-zinc-900 border-zinc-800/40 text-zinc-300"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {team.logoUrl ? (
                                <img
                                  src={team.logoUrl}
                                  alt={team.teamName}
                                  className="h-7 w-7 rounded bg-white object-cover flex-shrink-0 border border-zinc-700"
                                />
                              ) : (
                                <div className="h-7 w-7 rounded bg-zinc-800 text-brand flex items-center justify-center font-bold text-xs flex-shrink-0">
                                  <Shield className="h-4 w-4" />
                                </div>
                              )}
                              <span className="font-bold text-white text-xs truncate">
                                {team.teamName}
                              </span>
                            </div>

                            <span className="text-[10px] font-sans bg-zinc-800/90 text-zinc-300 px-2 py-0.5 rounded border border-zinc-700/50 flex-shrink-0 flex items-center gap-1">
                              <Trophy className="h-2.5 w-2.5 text-brand" />
                              {team.tournamentName}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-zinc-400 gap-2 flex-wrap font-sans">
                            <div className="flex items-center gap-3">
                              <span>Captain: <strong className="text-zinc-200">{team.captainName}</strong></span>
                              <span className="flex items-center gap-1 font-mono">
                                <Phone className="h-2.5 w-2.5 text-zinc-500" />
                                {team.whatsapp}
                              </span>
                            </div>

                            {team.userEmail && (
                              <div className="text-[10px] font-mono text-zinc-500 flex items-center gap-1">
                                <Mail className="h-2.5 w-2.5" />
                                {team.userEmail}
                              </div>
                            )}
                          </div>

                          <div className="text-[10px] text-emerald-400 font-sans flex items-center gap-1 mt-0.5">
                            <Sparkles className="h-2.5 w-2.5" />
                            Click to select user & auto-fill this squad&apos;s details
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="py-6 text-center text-xs text-zinc-500">
                      {isLoading ? (
                        "Searching registered teams..."
                      ) : (
                        <div>
                          <p>No past teams found matching &quot;{query}&quot;.</p>
                          {orgSlug && (
                            <p className="text-[10px] text-zinc-600 mt-1">
                              (Search is scoped to tournaments under {orgName || orgSlug})
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            )}
          </div>

          {!targetUserId && (
            <p className="text-[11px] text-zinc-500 font-sans">
              Leave unselected to register under your own account ({currentUserEmail || currentUserId}).
            </p>
          )}
        </>
      )}
    </div>
  );
}
