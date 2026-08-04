"use client";

import { useState, useMemo, useEffect, useTransition, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Save, User, Play, CheckCircle, Search, X, Camera, RefreshCw, Sparkles, Check } from "lucide-react";
import { bulkSubmitMatchScores, updateMatchStatus, getOcrSyncConfig } from "@/app/actions/v2-admin";
import { createBrowserClient } from "@/lib/supabase/client";
import { updateTournamentPointSystem } from "@/app/overlay/overlay-actions";
import { createWorker } from "tesseract.js";

type Team = { id: string; team_name: string; logo_url?: string; room_slot?: number; is_disqualified?: boolean; disqualification_reason?: string | null };
type Player = { id: string; player_name: string; tournament_team_id: string; is_disqualified?: boolean; disqualification_reason?: string | null };

export function ScoreForm({
  matchId,
  matchStatus,
  pointSystem,
  tournamentSlug,
  teams,
  players,
  initialTeamResults,
  initialPlayerResults
}: {
  matchId: string;
  matchStatus: string;
  pointSystem: any;
  tournamentSlug: string;
  teams: Team[];
  players: Player[];
  initialTeamResults: any[];
  initialPlayerResults: any[];
}) {
  // state structure: { teamId: { placement: number, playerKills: { playerId: number } } }
  const [scores, setScores] = useState<Record<string, { placement: number | "", playerKills: Record<string, number> }>>({});
  const [penalties, setPenalties] = useState<Record<string, { points: number | ""; reason: string }>>({});
  const [alivePlayers, setAlivePlayers] = useState<Record<string, boolean>>(
    pointSystem?.alive_players || {}
  );
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");

  const [showOcrPanel, setShowOcrPanel] = useState(false);
  const [ocrProgress, setOcrProgress] = useState("");
  const [ocrMode, setOcrMode] = useState<"live" | "results">("live");
  const [ocrImage, setOcrImage] = useState<string | null>(null);
  const [realtimeEnabled, setRealtimeEnabled] = useState(true);
  const [ocrTab, setOcrTab] = useState<"stream" | "detected">("stream");
  const [detectedTeams, setDetectedTeams] = useState<Record<string, { teamName: string; players: Array<{ id: string; playerName: string; kills: number; alive: boolean }> }>>({});
  const maskImageRef = useRef<HTMLImageElement | null>(null);
  const [ocrThreshold, setOcrThreshold] = useState(90);
  const [useMask, setUseMask] = useState(true);
  const [ocrDebugText, setOcrDebugText] = useState("");
  const [ocrEngine, setOcrEngine] = useState<"tesseract" | "windows">("windows");
  const lastUploadedFileRef = useRef<File | null>(null);

  // Screen/Window stream capture states
  const [isCapturingStream, setIsCapturingStream] = useState(false);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isProcessingRef = useRef(false);

  const getLevenshteinDistance = (s1: string, s2: string): number => {
    const len1 = s1.length;
    const len2 = s2.length;
    const matrix = Array.from({ length: len1 + 1 }, () => Array(len2 + 1).fill(0));
    for (let i = 0; i <= len1; i++) matrix[i][0] = i;
    for (let j = 0; j <= len2; j++) matrix[0][j] = j;

    for (let i = 1; i <= len1; i++) {
      for (let j = 1; j <= len2; j++) {
        if (s1[i - 1] === s2[j - 1]) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j - 1] + 1
          );
        }
      }
    }
    return matrix[len1][len2];
  };

  const getSimilarity = (a: string, b: string): number => {
    const dist = getLevenshteinDistance(a, b);
    const maxLen = Math.max(a.length, b.length);
    return maxLen === 0 ? 1.0 : 1.0 - dist / maxLen;
  };

  // Strip all non-alphanumeric characters for matching names with decorative symbols
  // e.g. "2Ghost亗Rider" -> "2ghostrider", "2Ghost±Rider" -> "2ghostrider"
  const stripSymbols = (s: string): string => s.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

  const checkPlayerNameMatch = (line: string, playerName: string): boolean => {
    const normalizedPlayer = playerName.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (normalizedPlayer.length < 3) return false;

    const normalizedLine = line.toLowerCase().replace(/[^a-z0-9]/g, "");

    // 1. Direct substring check on normalized strings (without spaces)
    if (normalizedLine.includes(normalizedPlayer)) {
      return true;
    }

    // 2. Sliding window fuzzy substring check on the whole normalized line
    const len = normalizedPlayer.length;
    const maxDist = Math.min(2, Math.floor(len * 0.25));
    for (let i = 0; i <= normalizedLine.length - len + maxDist; i++) {
      for (let w = len - maxDist; w <= len + maxDist; w++) {
        if (i + w <= normalizedLine.length) {
          const windowStr = normalizedLine.substring(i, i + w);
          if (getSimilarity(windowStr, normalizedPlayer) > 0.75) {
            return true;
          }
        }
      }
    }

    // 3. Segment-based check: split by non-alphanumeric and check if all segments of length >= 2 are present
    const segments = playerName.toLowerCase().split(/[^a-z0-9]+/).filter(s => s.length >= 2);
    if (segments.length > 1) {
      const allSegmentsFound = segments.every(seg => {
        if (normalizedLine.includes(seg)) return true;
        const words = line.toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z0-9]/g, ""));
        return words.some(w => getSimilarity(w, seg) > 0.7);
      });
      if (allSegmentsFound) {
        return true;
      }
    }

    // 4. Fallback: Word-by-word fuzzy similarity comparison
    const words = line.toLowerCase().split(/\s+/).map(w => w.replace(/[^a-z0-9]/g, ""));
    for (const word of words) {
      if (word.length >= 3 && getSimilarity(word, normalizedPlayer) > 0.7) {
        return true;
      }
    }

    return false;
  };

  const parseKills = (text: string): number => {
    const words = text.trim().split(/\s+/);

    for (let idx = 0; idx < words.length; idx++) {
      const word = words[idx];
      const cleanWord = word.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (!cleanWord) continue;

      // Skip standalone single character noise (like l, i, |) if followed by a number
      if (cleanWord.length === 1 && idx + 1 < words.length) {
        const nextWord = words[idx + 1].toLowerCase().replace(/[^a-z0-9]/g, "");
        const nextNormalized = nextWord
          .replace(/[oqd]/g, "0")
          .replace(/[litjf|]/g, "1")
          .replace(/[zs]/g, "2")
          .replace(/b/g, "8")
          .replace(/a/g, "4")
          .replace(/g/g, "9");
        if (/^\d+$/.test(nextNormalized)) {
          continue;
        }
      }

      const normalized = cleanWord
        .replace(/[oqd]/g, "0")
        .replace(/[litjf|]/g, "1")
        .replace(/[zs]/g, "2")
        .replace(/b/g, "8")
        .replace(/a/g, "4")
        .replace(/g/g, "9");

      if (/^\d+$/.test(normalized)) {
        const firstDigits = normalized.match(/^\d+/);
        if (firstDigits) {
          return parseInt(firstDigits[0], 10);
        }
      }
    }

    return 0;
  };

  const parseLiveOverlayText = (text: string) => {
    const lines = text.split("\n");
    const playerToTeamMap = new Map<string, string>();
    players.forEach(p => {
      playerToTeamMap.set(p.id, p.tournament_team_id);
    });

    const scoresUpdates: Record<string, Record<string, number>> = {};
    const aliveUpdates: Record<string, boolean> = {};
    const frameDetectedChanges: Array<{ teamId: string, teamName: string, player: { id: string, playerName: string, kills: number, alive: boolean } }> = [];

    lines.forEach(line => {
      const words = line.split(/\s+/);

      players.forEach(p => {
        const isMatched = checkPlayerNameMatch(line, p.player_name);

        if (isMatched) {
          aliveUpdates[p.id] = true;

          // Find text following the player's name
          const lowerLine = line.toLowerCase();

          // Split player's name to find the segments
          const segments = p.player_name.toLowerCase().split(/[^a-z0-9]+/).filter(s => s.length >= 2);
          let lastIndex = -1;
          let segmentLength = 0;

          if (segments.length > 0) {
            const lastSeg = segments[segments.length - 1];
            lastIndex = lowerLine.lastIndexOf(lastSeg);
            segmentLength = lastSeg.length;
          }

          let killsPart = "";
          if (lastIndex !== -1) {
            killsPart = line.substring(lastIndex + segmentLength);
          } else {
            const nameIndex = lowerLine.indexOf(p.player_name.toLowerCase());
            if (nameIndex !== -1) {
              killsPart = line.substring(nameIndex + p.player_name.length);
            } else {
              killsPart = words[words.length - 1];
            }
          }

          const lineKills = parseKills(killsPart);

          const teamId = playerToTeamMap.get(p.id);
          if (teamId) {
            const teamObj = sortedTeams.find(t => t.id === teamId);
            const teamName = teamObj ? teamObj.team_name : "Unknown Team";

            frameDetectedChanges.push({
              teamId,
              teamName,
              player: {
                id: p.id,
                playerName: p.player_name,
                kills: lineKills,
                alive: true
              }
            });

            if (!scoresUpdates[teamId]) {
              scoresUpdates[teamId] = {};
            }
            scoresUpdates[teamId][p.id] = lineKills;
          }
        }
      });
    });

    setScores(prev => {
      const next = { ...prev };
      Object.entries(scoresUpdates).forEach(([teamId, playerKills]) => {
        if (!next[teamId]) {
          next[teamId] = { placement: "", playerKills: {} };
        } else {
          next[teamId] = {
            ...next[teamId],
            playerKills: { ...next[teamId].playerKills }
          };
        }
        Object.entries(playerKills).forEach(([playerId, kills]) => {
          next[teamId].playerKills[playerId] = kills;
        });
      });
      return next;
    });

    let nextAliveGlobal: Record<string, boolean> = {};
    setAlivePlayers(prev => {
      const next = { ...prev, ...aliveUpdates };
      nextAliveGlobal = next;
      return next;
    });

    setDetectedTeams(prev => {
      const next = { ...prev };
      frameDetectedChanges.forEach(({ teamId, teamName, player }) => {
        if (!next[teamId]) {
          next[teamId] = { teamName, players: [] };
        } else {
          next[teamId] = {
            ...next[teamId],
            players: [...next[teamId].players]
          };
        }

        const existingPlayerIdx = next[teamId].players.findIndex(pl => pl.id === player.id);
        if (existingPlayerIdx === -1) {
          next[teamId].players.push(player);
        } else {
          next[teamId].players[existingPlayerIdx] = player;
        }
      });
      return next;
    });

    if (realtimeEnabled && broadcastChannel) {
      broadcastChannel.send({
        type: 'broadcast',
        event: 'update_data',
        payload: { timestamp: Date.now() }
      });
    }

    startTransition(async () => {
      const updatedPointSystem = {
        ...(pointSystem || {}),
        alive_players: nextAliveGlobal
      };
      await updateTournamentPointSystem(tournamentSlug, updatedPointSystem);
    });
  };

  const parseResultsText = (text: string) => {
    const lines = text.split("\n");
    const playerToTeamMap = new Map<string, string>();
    players.forEach(p => {
      playerToTeamMap.set(p.id, p.tournament_team_id);
    });

    const placementUpdates: Record<string, number> = {};
    const scoresUpdates: Record<string, Record<string, number>> = {};
    const aliveUpdates: Record<string, boolean> = {};
    const frameDetectedChanges: Array<{ teamId: string, teamName: string, player: { id: string, playerName: string, kills: number, alive: boolean } }> = [];
    let currentRank = 0;

    lines.forEach(line => {
      const cleanLine = line.toLowerCase().trim();
      const rankMatch = cleanLine.match(/^(?:rank\s*)?(\d+)(?:st|nd|rd|th)?\b/);
      if (rankMatch) {
        const potentialRank = parseInt(rankMatch[1]);
        if (potentialRank > 0 && potentialRank <= 25) {
          currentRank = potentialRank;
        }
      }

      players.forEach(p => {
        const isMatched = checkPlayerNameMatch(line, p.player_name);

        if (isMatched) {
          const teamId = playerToTeamMap.get(p.id);
          if (teamId) {
            const teamObj = sortedTeams.find(t => t.id === teamId);
            const teamName = teamObj ? teamObj.team_name : "Unknown Team";

            const lowerLine = line.toLowerCase();

            const segments = p.player_name.toLowerCase().split(/[^a-z0-9]+/).filter(s => s.length >= 2);
            let lastIndex = -1;
            let segmentLength = 0;

            if (segments.length > 0) {
              const lastSeg = segments[segments.length - 1];
              lastIndex = lowerLine.lastIndexOf(lastSeg);
              segmentLength = lastSeg.length;
            }

            let killsPart = "";
            if (lastIndex !== -1) {
              killsPart = line.substring(lastIndex + segmentLength);
            } else {
              const nameIndex = lowerLine.indexOf(p.player_name.toLowerCase());
              if (nameIndex !== -1) {
                killsPart = line.substring(nameIndex + p.player_name.length);
              } else {
                const words = line.split(/\s+/);
                killsPart = words[words.length - 1];
              }
            }

            const lineKills = parseKills(killsPart);

            frameDetectedChanges.push({
              teamId,
              teamName,
              player: {
                id: p.id,
                playerName: p.player_name,
                kills: lineKills,
                alive: false
              }
            });

            if (!scoresUpdates[teamId]) {
              scoresUpdates[teamId] = {};
            }
            scoresUpdates[teamId][p.id] = lineKills;

            if (currentRank > 0) {
              placementUpdates[teamId] = currentRank;
            }

            aliveUpdates[p.id] = false;
          }
        }
      });
    });

    setScores(prev => {
      const next = { ...prev };
      Object.entries(scoresUpdates).forEach(([teamId, playerKills]) => {
        if (!next[teamId]) {
          next[teamId] = { placement: "", playerKills: {} };
        } else {
          next[teamId] = {
            ...next[teamId],
            playerKills: { ...next[teamId].playerKills }
          };
        }
        Object.entries(playerKills).forEach(([playerId, kills]) => {
          next[teamId].playerKills[playerId] = kills;
        });
      });
      Object.entries(placementUpdates).forEach(([teamId, placement]) => {
        if (next[teamId]) {
          next[teamId].placement = placement;
        }
      });
      return next;
    });

    let nextAliveGlobal: Record<string, boolean> = {};
    setAlivePlayers(prev => {
      const next = { ...prev, ...aliveUpdates };
      nextAliveGlobal = next;
      return next;
    });

    setDetectedTeams(prev => {
      const next = { ...prev };
      frameDetectedChanges.forEach(({ teamId, teamName, player }) => {
        if (!next[teamId]) {
          next[teamId] = { teamName, players: [] };
        } else {
          next[teamId] = {
            ...next[teamId],
            players: [...next[teamId].players]
          };
        }

        const existingPlayerIdx = next[teamId].players.findIndex(pl => pl.id === player.id);
        if (existingPlayerIdx === -1) {
          next[teamId].players.push(player);
        } else {
          next[teamId].players[existingPlayerIdx] = player;
        }
      });
      return next;
    });

    if (realtimeEnabled && broadcastChannel) {
      broadcastChannel.send({
        type: 'broadcast',
        event: 'update_data',
        payload: { timestamp: Date.now() }
      });
    }

    startTransition(async () => {
      const updatedPointSystem = {
        ...(pointSystem || {}),
        alive_players: nextAliveGlobal
      };
      await updateTournamentPointSystem(tournamentSlug, updatedPointSystem);
    });
  };

  const preprocessCanvasForOcr = (canvas: HTMLCanvasElement, threshold: number, applyMask: boolean) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    let maskData: Uint8ClampedArray | null = null;
    if (applyMask && maskImageRef.current) {
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = width;
      maskCanvas.height = height;
      const maskCtx = maskCanvas.getContext("2d");
      if (maskCtx) {
        maskCtx.drawImage(maskImageRef.current, 0, 0, width, height);
        maskData = maskCtx.getImageData(0, 0, width, height).data;
      }
    }

    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    // Convert pixels to binary high-contrast (black text on white background)
    for (let i = 0; i < data.length; i += 4) {
      let isMaskedOut = false;
      if (maskData) {
        const maskR = maskData[i];
        const maskG = maskData[i + 1];
        const maskB = maskData[i + 2];
        const maskV = 0.2126 * maskR + 0.7152 * maskG + 0.0722 * maskB;
        if (maskV < 100) {
          isMaskedOut = true;
        }
      }

      if (isMaskedOut) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
      } else {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const v = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const color = v > threshold ? 0 : 255;

        data[i] = color;
        data[i + 1] = color;
        data[i + 2] = color;
      }
    }

    ctx.putImageData(imageData, 0, 0);
  };

  const parseWindowsOverlayData = (data: any) => {
    const playerToTeamMap = new Map<string, string>();
    players.forEach(p => {
      playerToTeamMap.set(p.id, p.tournament_team_id);
    });

    const scoresUpdates: Record<string, Record<string, number>> = {};
    const aliveUpdates: Record<string, boolean> = {};
    const frameDetectedChanges: Array<{ teamId: string, teamName: string, player: { id: string, playerName: string, kills: number, alive: boolean } }> = [];

    if (data.slots) {
      Object.entries(data.slots).forEach(([slotName, _slotInfo]) => {
        const slotInfo = _slotInfo as any;
        if (slotInfo.players) {
          (slotInfo.players as any[]).forEach((ocrPlayer) => {
            let bestMatch: any = null;
            let bestScore = 0;

            players.forEach(p => {
              const score = getSimilarity(stripSymbols(p.player_name), stripSymbols(ocrPlayer.name));
              if (score > bestScore) {
                bestScore = score;
                bestMatch = p;
              }
            });

            if (bestMatch && bestScore > 0.75) {
              const teamId = playerToTeamMap.get(bestMatch.id);
              if (teamId) {
                const teamObj = sortedTeams.find(t => t.id === teamId);
                const teamName = teamObj ? teamObj.team_name : "Unknown Team";

                frameDetectedChanges.push({
                  teamId,
                  teamName,
                  player: {
                    id: bestMatch.id,
                    playerName: bestMatch.player_name,
                    kills: ocrPlayer.eliminations,
                    alive: ocrPlayer.alive
                  }
                });

                if (!scoresUpdates[teamId]) {
                  scoresUpdates[teamId] = {};
                }
                scoresUpdates[teamId][bestMatch.id] = ocrPlayer.eliminations;

                aliveUpdates[bestMatch.id] = ocrPlayer.alive;
              }
            }
          });
        }
      });
    }

    setScores(prev => {
      const next = { ...prev };
      Object.entries(scoresUpdates).forEach(([teamId, playerKills]) => {
        if (!next[teamId]) {
          next[teamId] = { placement: "", playerKills: {} };
        } else {
          next[teamId] = {
            ...next[teamId],
            playerKills: { ...next[teamId].playerKills }
          };
        }
        Object.entries(playerKills).forEach(([playerId, kills]) => {
          next[teamId].playerKills[playerId] = kills;
        });
      });
      return next;
    });

    let nextAliveGlobal: Record<string, boolean> = {};
    setAlivePlayers(prev => {
      const next = { ...prev, ...aliveUpdates };
      nextAliveGlobal = next;
      return next;
    });

    setDetectedTeams(prev => {
      const next = { ...prev };
      frameDetectedChanges.forEach(({ teamId, teamName, player }) => {
        if (!next[teamId]) {
          next[teamId] = { teamName, players: [] };
        } else {
          next[teamId] = {
            ...next[teamId],
            players: [...next[teamId].players]
          };
        }

        const existingPlayerIdx = next[teamId].players.findIndex(pl => pl.id === player.id);
        if (existingPlayerIdx === -1) {
          next[teamId].players.push(player);
        } else {
          next[teamId].players[existingPlayerIdx] = player;
        }
      });
      return next;
    });

    if (realtimeEnabled && broadcastChannel) {
      broadcastChannel.send({
        type: 'broadcast',
        event: 'update_data',
        payload: { timestamp: Date.now() }
      });
    }

    startTransition(async () => {
      const updatedPointSystem = {
        ...(pointSystem || {}),
        alive_players: nextAliveGlobal
      };
      await updateTournamentPointSystem(tournamentSlug, updatedPointSystem);
    });
  };

  const parseWindowsResultsData = (data: any) => {
    const playerToTeamMap = new Map<string, string>();
    players.forEach(p => {
      playerToTeamMap.set(p.id, p.tournament_team_id);
    });

    const placementUpdates: Record<string, number> = {};
    const scoresUpdates: Record<string, Record<string, number>> = {};
    const aliveUpdates: Record<string, boolean> = {};
    const frameDetectedChanges: Array<{ teamId: string, teamName: string, player: { id: string, playerName: string, kills: number, alive: boolean } }> = [];

    if (data.ranks) {
      Object.entries(data.ranks).forEach(([rankKey, _rankInfo]) => {
        const rankInfo = _rankInfo as any;
        const rank = rankInfo.rank;
        if (rankInfo.players) {
          (rankInfo.players as any[]).forEach((ocrPlayer) => {
            let bestMatch: any = null;
            let bestScore = 0;

            players.forEach(p => {
              const score = getSimilarity(stripSymbols(p.player_name), stripSymbols(ocrPlayer.name));
              if (score > bestScore) {
                bestScore = score;
                bestMatch = p;
              }
            });

            if (bestMatch && bestScore > 0.75) {
              const teamId = playerToTeamMap.get(bestMatch.id);
              if (teamId) {
                const teamObj = sortedTeams.find(t => t.id === teamId);
                const teamName = teamObj ? teamObj.team_name : "Unknown Team";

                frameDetectedChanges.push({
                  teamId,
                  teamName,
                  player: {
                    id: bestMatch.id,
                    playerName: bestMatch.player_name,
                    kills: ocrPlayer.finishes || 0,
                    alive: false
                  }
                });

                if (!scoresUpdates[teamId]) {
                  scoresUpdates[teamId] = {};
                }
                scoresUpdates[teamId][bestMatch.id] = ocrPlayer.finishes || 0;

                if (rank > 0) {
                  placementUpdates[teamId] = rank;
                }

                aliveUpdates[bestMatch.id] = false;
              }
            }
          });
        }
      });
    }

    setScores(prev => {
      const next = { ...prev };
      Object.entries(scoresUpdates).forEach(([teamId, playerKills]) => {
        if (!next[teamId]) {
          next[teamId] = { placement: "", playerKills: {} };
        } else {
          next[teamId] = {
            ...next[teamId],
            playerKills: { ...next[teamId].playerKills }
          };
        }
        Object.entries(playerKills).forEach(([playerId, kills]) => {
          next[teamId].playerKills[playerId] = kills;
        });
      });
      Object.entries(placementUpdates).forEach(([teamId, placement]) => {
        if (next[teamId]) {
          next[teamId].placement = placement;
        }
      });
      return next;
    });

    let nextAliveGlobal: Record<string, boolean> = {};
    setAlivePlayers(prev => {
      const next = { ...prev, ...aliveUpdates };
      nextAliveGlobal = next;
      return next;
    });

    setDetectedTeams(prev => {
      const next = { ...prev };
      frameDetectedChanges.forEach(({ teamId, teamName, player }) => {
        if (!next[teamId]) {
          next[teamId] = { teamName, players: [] };
        } else {
          next[teamId] = {
            ...next[teamId],
            players: [...next[teamId].players]
          };
        }

        const existingPlayerIdx = next[teamId].players.findIndex(pl => pl.id === player.id);
        if (existingPlayerIdx === -1) {
          next[teamId].players.push(player);
        } else {
          next[teamId].players[existingPlayerIdx] = player;
        }
      });
      return next;
    });

    if (realtimeEnabled && broadcastChannel) {
      broadcastChannel.send({
        type: 'broadcast',
        event: 'update_data',
        payload: { timestamp: Date.now() }
      });
    }

    startTransition(async () => {
      const updatedPointSystem = {
        ...(pointSystem || {}),
        alive_players: nextAliveGlobal
      };
      await updateTournamentPointSystem(tournamentSlug, updatedPointSystem);
    });
  };

  const processOcrWithWindows = async (canvas: HTMLCanvasElement) => {
    setOcrProgress("Uploading to Windows Native OCR...");
    return new Promise<void>((resolve, reject) => {
      canvas.toBlob(async (blob) => {
        if (!blob) {
          reject(new Error("Empty blob"));
          return;
        }
        try {
          const formData = new FormData();
          formData.append("file", blob, "screenshot.jpg");
          const playerListWithSlots = players.map(p => {
            const team = teams.find(t => t.id === p.tournament_team_id);
            return {
              id: p.id,
              player_name: p.player_name,
              tournament_team_id: p.tournament_team_id,
              room_slot: team?.room_slot
            };
          });
          formData.append("players", JSON.stringify(playerListWithSlots));

          const res = await fetch("http://127.0.0.1:8000/api/upload", {
            method: "POST",
            body: formData,
          });

          if (!res.ok) {
            throw new Error(`Local OCR server returned ${res.status}`);
          }

          const data = await res.json();
          setOcrDebugText(JSON.stringify(data, null, 2));

          setOcrProgress("Syncing Windows OCR data...");
          if (data.screen_type === "in_game_overlay") {
            parseWindowsOverlayData(data);
          } else if (data.screen_type === "match_results") {
            parseWindowsResultsData(data);
          }
          resolve();
        } catch (err) {
          console.error("Windows OCR failed:", err);
          reject(err);
        }
      }, "image/jpeg");
    });
  };

  const processOcrImage = async (file: File) => {
    setOcrProgress("Initializing OCR Engine...");
    setOcrDebugText("");
    try {
      setOcrProgress("Preprocessing screenshot...");
      const imgElement = document.createElement("img");
      imgElement.src = URL.createObjectURL(file);
      await new Promise((resolve) => {
        imgElement.onload = resolve;
      });

      const canvas = document.createElement("canvas");
      // Upscale image: aim for width of 2500px for high-definition text size
      const targetWidth = 2500;
      const scale = Math.max(1, targetWidth / imgElement.width);
      canvas.width = imgElement.width * scale;
      canvas.height = imgElement.height * scale;

      const ctx = canvas.getContext("2d");
      if (ctx) {
        // Boost local contrast on GPU before binarization to handle varying text sizes
        ctx.filter = "grayscale(1) contrast(3.5) brightness(1.1)";
        ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);
        ctx.filter = "none";

        preprocessCanvasForOcr(canvas, ocrThreshold, ocrMode === "live" && useMask);
        // Set the binarized canvas as the preview image
        setOcrImage(canvas.toDataURL("image/jpeg"));
      }

      if (ocrEngine === "windows") {
        await processOcrWithWindows(canvas);
      } else {
        const worker = await createWorker("eng", 1, {
          langPath: "https://tessdata.projectnaptha.com/4.0.0_best"
        });
        await worker.setParameters({
          tessedit_pageseg_mode: "6" as any
        });

        setOcrProgress("Analyzing text...");
        const { data: { text } } = await worker.recognize(canvas);
        setOcrDebugText(text);
        await worker.terminate();

        setOcrProgress("Fuzzy matching rosters...");
        if (ocrMode === "live") {
          parseLiveOverlayText(text);
        } else {
          parseResultsText(text);
        }
      }

      setOcrProgress("");
      setToastMsg("✅ Screenshot scanned successfully!");
    } catch (err) {
      console.error("OCR process error:", err);
      setOcrProgress("");
      setToastMsg("❌ OCR scan failed!");
    }
  };

  const handleOcrFileSelect = (file: File) => {
    lastUploadedFileRef.current = file;
    processOcrImage(file);
  };

  // Re-run OCR on last uploaded file when threshold or mask setting changes
  useEffect(() => {
    if (lastUploadedFileRef.current && !isCapturingStream) {
      processOcrImage(lastUploadedFileRef.current);
    }
  }, [ocrThreshold, useMask, ocrEngine]);

  // Screen Media Capture Stream handlers
  const startStreamCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 3 }
        },
        audio: false
      });

      mediaStreamRef.current = stream;
      setIsCapturingStream(true);
      setOcrProgress("Stream capture active. Capturing at 3 FPS...");

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }

      stream.getVideoTracks()[0].onended = () => {
        stopStreamCapture();
      };
    } catch (err) {
      console.error("Failed to start screen capture:", err);
      setToastMsg("❌ Screen capture failed or denied!");
    }
  };

  const stopStreamCapture = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCapturingStream(false);
    setOcrProgress("");
  };

  // Stream Frame Capture Interval Effect (at 3 FPS)
  useEffect(() => {
    let intervalId: any = null;
    let activeWorker: any = null;

    if (isCapturingStream) {
      if (ocrEngine === "tesseract") {
        const initWorker = async () => {
          try {
            activeWorker = await createWorker("eng", 1, {
              langPath: "https://tessdata.projectnaptha.com/4.0.0_best"
            });
            await activeWorker.setParameters({
              tessedit_pageseg_mode: "6" as any
            });
          } catch (err) {
            console.error("Failed to initialize Tesseract worker for stream:", err);
          }
        };
        initWorker();
      }

      // Trigger every 333ms (~3 FPS)
      intervalId = setInterval(async () => {
        if (isProcessingRef.current) return;
        if (ocrEngine === "tesseract" && !activeWorker) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.paused || video.ended) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        // Upscale captured frame: aim for width of 2500px
        const targetWidth = 2500;
        const scale = Math.max(1, targetWidth / video.videoWidth);
        canvas.width = video.videoWidth * scale;
        canvas.height = video.videoHeight * scale;

        // Boost local contrast on GPU before binarization to handle varying text sizes
        ctx.filter = "grayscale(1) contrast(3.5) brightness(1.1)";
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.filter = "none";

        // Binarize the stream capture canvas
        preprocessCanvasForOcr(canvas, ocrThreshold, ocrMode === "live" && useMask);

        if (ocrEngine === "windows") {
          isProcessingRef.current = true;
          processOcrWithWindows(canvas)
            .then(() => {
              setOcrImage(canvas.toDataURL("image/jpeg"));
            })
            .catch((err) => {
              console.error("Stream Windows OCR error:", err);
            })
            .finally(() => {
              isProcessingRef.current = false;
            });
        } else {
          canvas.toBlob(async (blob) => {
            if (!blob || !activeWorker) return;

            isProcessingRef.current = true;
            try {
              // Recognize text directly from preprocessed canvas
              const { data: { text } } = await activeWorker.recognize(canvas);
              setOcrDebugText(text);

              // Set local preview to binarized canvas data URL for instant debug feedback
              setOcrImage(canvas.toDataURL("image/jpeg"));

              if (ocrMode === "live") {
                parseLiveOverlayText(text);
              } else {
                parseResultsText(text);
              }
            } catch (err) {
              console.error("Frame OCR error:", err);
            } finally {
              isProcessingRef.current = false;
            }
          }, "image/jpeg");
        }

      }, 333);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
      if (activeWorker) {
        activeWorker.terminate();
      }
    };
  }, [isCapturingStream, ocrMode, ocrThreshold, ocrEngine, useMask, scores, alivePlayers]);

  const sortedTeams = useMemo(() => {
    return [...teams].sort((a, b) => {
      const slotA = a.room_slot ?? 999;
      const slotB = b.room_slot ?? 999;
      if (slotA !== slotB) return slotA - slotB;
      return a.team_name.localeCompare(b.team_name);
    });
  }, [teams]);

  const matchingTeamsCount = useMemo(() => {
    if (!searchQuery.trim()) return sortedTeams.length;
    const query = searchQuery.toLowerCase();
    return sortedTeams.filter(team => {
      if (team.team_name.toLowerCase().includes(query)) return true;
      const teamPlayers = players.filter(p => p.tournament_team_id === team.id);
      return teamPlayers.some(p => p.player_name.toLowerCase().includes(query));
    }).length;
  }, [sortedTeams, players, searchQuery]);

  useEffect(() => {
    if (hasLoadedInitial.current) return;

    const initialState: Record<string, { placement: number | "", playerKills: Record<string, number> }> = {};
    const initialPenalties: Record<string, { points: number | "", reason: string }> = {};

    initialTeamResults.forEach(tr => {
      initialState[tr.team_id] = {
        placement: tr.placement || "",
        playerKills: {}
      };
      initialPenalties[tr.team_id] = {
        points: tr.penalty_points ?? "",
        reason: tr.penalty_reason || ""
      };
    });

    initialPlayerResults.forEach(pr => {
      if (!initialState[pr.team_id]) {
        initialState[pr.team_id] = { placement: "", playerKills: {} };
      }
      initialState[pr.team_id].playerKills[pr.player_id] = pr.kills || 0;
    });

    setScores(initialState);
    setPenalties(initialPenalties);

    // Set hasLoadedInitial to true after state has settled
    const timer = setTimeout(() => {
      hasLoadedInitial.current = true;
    }, 200);
    return () => clearTimeout(timer);
  }, [initialTeamResults, initialPlayerResults]);

  const [autosaveStatus, setAutosaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const hasLoadedInitial = useRef(false);

  const performAutosave = async () => {
    setAutosaveStatus("saving");
    try {
      const formData = new FormData();
      formData.append("match_id", matchId);
      formData.append("team_ids", sortedTeams.map(t => t.id).join(","));

      sortedTeams.forEach(team => {
        const teamData = scores[team.id];
        const penaltyData = penalties[team.id];
        if (teamData) {
          formData.append(`placement_${team.id}`, (teamData.placement || "").toString());

          const stats = calculateTeamStats(team.id);
          formData.append(`kills_${team.id}`, stats.totalKills.toString());
          formData.append(`points_${team.id}`, stats.points.toString());
          formData.append(`penalty_points_${team.id}`, (penaltyData?.points || 0).toString());
          formData.append(`penalty_reason_${team.id}`, penaltyData?.reason || "");

          Object.entries(teamData.playerKills || {}).forEach(([pId, kills]) => {
            formData.append(`player_kill_${team.id}_${pId}`, kills.toString());
          });
        }
      });

      await bulkSubmitMatchScores(formData);

      // Trigger overlay update instantly without waiting for postgres replication
      if (realtimeEnabled && broadcastChannel) {
        broadcastChannel.send({
          type: 'broadcast',
          event: 'update_data',
          payload: { timestamp: Date.now() }
        });
      }

      setAutosaveStatus("saved");
      setTimeout(() => {
        setAutosaveStatus(prev => prev === "saved" ? "idle" : prev);
      }, 2000);
    } catch (err) {
      console.error("Autosave failed:", err);
      setAutosaveStatus("error");
    }
  };

  useEffect(() => {
    if (!hasLoadedInitial.current || Object.keys(scores).length === 0) return;

    const timer = setTimeout(() => {
      performAutosave();
    }, 800); // 800ms debounce

    return () => clearTimeout(timer);
  }, [scores, penalties]);

  useEffect(() => {
    if (hasLoadedInitial.current) return;
    if (pointSystem?.alive_players) {
      setAlivePlayers(pointSystem.alive_players);
    }
  }, [pointSystem]);

  const handleTogglePlayerAlive = (playerId: string, makeAlive: boolean) => {
    const updatedAlive = { ...alivePlayers, [playerId]: makeAlive };
    setAlivePlayers(updatedAlive);

    const player = players.find(p => p.id === playerId);
    if (player) {
      const teamId = player.tournament_team_id;
      const teamPlayers = players.filter(p => p.tournament_team_id === teamId);
      const allDeadNow = teamPlayers.length > 0 && teamPlayers.every(p => updatedAlive[p.id] === false || p.is_disqualified);
      
      if (allDeadNow && !makeAlive) {
        const teamObj = teams.find(t => t.id === teamId);
        const placementVal = scores[teamId]?.placement || 16;
        if (realtimeEnabled && broadcastChannel && teamObj) {
          console.log("🚨 [ScoreForm] Broadcasting team_eliminated event for:", teamObj.team_name);
          broadcastChannel.send({
            type: 'broadcast',
            event: 'team_eliminated',
            payload: {
              teamId: teamObj.id,
              teamName: teamObj.team_name,
              logoUrl: teamObj.logo_url,
              placement: Number(placementVal) || 16
            }
          });
        }
      }
    }

    // Broadcast update_data instantly to OBS overlays
    if (realtimeEnabled && broadcastChannel) {
      broadcastChannel.send({
        type: 'broadcast',
        event: 'update_data',
        payload: { timestamp: Date.now() }
      });
    }

    startTransition(async () => {
      const updatedPointSystem = {
        ...(pointSystem || {}),
        alive_players: updatedAlive
      };
      await updateTournamentPointSystem(tournamentSlug, updatedPointSystem);
    });
  };

  const handleToggleTeamAlive = (teamId: string, makeAlive: boolean) => {
    const teamPlayers = players.filter(p => p.tournament_team_id === teamId);
    if (teamPlayers.length === 0) return;

    const updatedAlive = { ...alivePlayers };
    teamPlayers.forEach(p => {
      updatedAlive[p.id] = makeAlive;
    });
    setAlivePlayers(updatedAlive);

    const teamObj = teams.find(t => t.id === teamId);
    if (!makeAlive && teamObj && realtimeEnabled && broadcastChannel) {
      const placementVal = scores[teamId]?.placement || 16;
      console.log("🚨 [ScoreForm] Broadcasting team_eliminated event from handleToggleTeamAlive for:", teamObj.team_name);
      broadcastChannel.send({
        type: 'broadcast',
        event: 'team_eliminated',
        payload: {
          teamId: teamObj.id,
          teamName: teamObj.team_name,
          logoUrl: teamObj.logo_url,
          placement: Number(placementVal) || 16
        }
      });
    }

    // Broadcast update_data instantly to OBS overlays
    if (realtimeEnabled && broadcastChannel) {
      broadcastChannel.send({
        type: 'broadcast',
        event: 'update_data',
        payload: { timestamp: Date.now() }
      });
    }

    startTransition(async () => {
      const updatedPointSystem = {
        ...(pointSystem || {}),
        alive_players: updatedAlive
      };
      await updateTournamentPointSystem(tournamentSlug, updatedPointSystem);
    });
  };

  const handlePlacementChange = (teamId: string, val: string) => {
    const parsedPlacement = val === "" ? "" : parseInt(val) || 0;
    setScores(prev => ({
      ...prev,
      [teamId]: {
        ...prev[teamId],
        placement: parsedPlacement,
        playerKills: prev[teamId]?.playerKills || {}
      }
    }));

    if (parsedPlacement && parsedPlacement > 0) {
      const teamObj = teams.find(t => t.id === teamId);
      if (realtimeEnabled && broadcastChannel && teamObj) {
        console.log("🚨 [ScoreForm] Broadcasting team_eliminated event from handlePlacementChange for:", teamObj.team_name);
        broadcastChannel.send({
          type: 'broadcast',
          event: 'team_eliminated',
          payload: {
            teamId: teamObj.id,
            teamName: teamObj.team_name,
            logoUrl: teamObj.logo_url,
            placement: parsedPlacement
          }
        });
      }
    }
  };

  const handleKillChange = (teamId: string, playerId: string, val: string) => {
    // Prevent updating kills if the player is marked as dead
    if (alivePlayers[playerId] === false) return;

    setScores(prev => ({
      ...prev,
      [teamId]: {
        ...prev[teamId],
        placement: prev[teamId]?.placement ?? "",
        playerKills: {
          ...(prev[teamId]?.playerKills || {}),
          [playerId]: val === "" ? 0 : parseInt(val) || 0
        }
      }
    }));
  };

  const handlePenaltyChange = (teamId: string, pts: string, reason?: string) => {
    setPenalties(prev => ({
      ...prev,
      [teamId]: {
        points: pts === "" ? "" : Math.max(0, parseInt(pts) || 0),
        reason: reason !== undefined ? reason : (prev[teamId]?.reason || "")
      }
    }));
  };

  const calculateTeamStats = (teamId: string) => {
    const teamData = scores[teamId];
    const penaltyData = penalties[teamId];
    const penaltyPts = typeof penaltyData?.points === "number" ? penaltyData.points : parseInt(penaltyData?.points as string) || 0;

    if (!teamData) return { totalKills: 0, points: 0 - penaltyPts, placementPoints: 0, killPoints: 0, penaltyPoints: penaltyPts };

    const totalKills = Object.values(teamData.playerKills || {}).reduce((sum, kills) => sum + (kills || 0), 0);
    let points = 0;
    let placePoints = 0;
    let killPoints = 0;

    if (pointSystem) {
      killPoints = (pointSystem.kill_points || 1) * totalKills;
      placePoints = teamData.placement ? (pointSystem.placement?.[teamData.placement.toString()] || 0) : 0;
      points = killPoints + placePoints - penaltyPts;
    }

    return { totalKills, points, placementPoints: placePoints, killPoints, penaltyPoints: penaltyPts };
  };

  const [toastMsg, setToastMsg] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [broadcastChannel, setBroadcastChannel] = useState<any>(null);

  useEffect(() => {
    const supabase = createBrowserClient();
    const channel = supabase.channel('overlay-updates');
    channel.subscribe();
    setBroadcastChannel(channel);

    // Preload mask image
    const img = new window.Image();
    img.src = "/mask.jpg";
    img.onload = () => {
      maskImageRef.current = img;
    };

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Sync registered players and match configuration to the local PaddleOCR server whenever the panel is open
  useEffect(() => {
    if (showOcrPanel && ocrEngine === "windows") {
      const playerListWithSlots = players.map(p => {
        const team = teams.find(t => t.id === p.tournament_team_id);
        return {
          id: p.id,
          player_name: p.player_name,
          tournament_team_id: p.tournament_team_id,
          room_slot: team?.room_slot
        };
      });

      // 1. Sync players list
      fetch("http://127.0.0.1:8000/api/players", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ players: playerListWithSlots })
      }).catch(err => console.warn("Failed to sync players to local OCR server:", err));

      // 2. Sync active match config - key comes from the server, never hardcoded here
      getOcrSyncConfig(matchId).then((expected) => {
        fetch("http://127.0.0.1:8000/api/config")
          .then(res => res.json())
          .then(currentConfig => {
            if (currentConfig.webhook_url !== expected.webhook_url || currentConfig.api_key !== expected.api_key) {
              fetch("http://127.0.0.1:8000/api/config", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ...currentConfig, ...expected, auto_sync: true })
              }).catch(err => console.warn("Failed to sync config to local OCR server:", err));
            }
          })
          .catch(err => console.warn("Failed to fetch config from local OCR server:", err));
      });
    }
  }, [showOcrPanel, ocrEngine, players, teams, matchId]);

  const onSubmitAction = async (formData: FormData) => {
    setIsSaving(true);
    try {
      await bulkSubmitMatchScores(formData);

      // Trigger overlay update instantly without waiting for postgres replication
      if (realtimeEnabled && broadcastChannel) {
        broadcastChannel.send({
          type: 'broadcast',
          event: 'update_data',
          payload: { timestamp: Date.now() }
        });
      }

      setToastMsg("✅ Scores saved successfully!");
    } catch (e) {
      setToastMsg("❌ Error saving scores!");
    } finally {
      setIsSaving(false);
      setTimeout(() => setToastMsg(""), 3000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-zinc-950/90 border border-brand/40 text-white px-5 py-3.5 rounded-xl shadow-[0_4px_30px_rgba(0,0,0,0.9),0_0_20px_rgba(244,63,94,0.2)] flex items-center gap-3 z-50 animate-in fade-in slide-in-from-bottom-5 backdrop-blur-xl">
          <Sparkles className="h-4 w-4 text-brand animate-pulse shrink-0" />
          <span className="font-bold text-sm tracking-wide">{toastMsg}</span>
        </div>
      )}

      {/* Match Status Controls */}
      <div className="glass-card p-6 border border-zinc-800 rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500 mb-1">Match Status</h3>
            <span className={`px-3 py-1 text-xs font-bold uppercase tracking-widest rounded border ${matchStatus === 'completed' ? 'bg-zinc-800 text-zinc-400 border-zinc-700' :
                matchStatus === 'active' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/30' :
                  'bg-brand/10 text-brand border-brand/30'
              }`}>
              {matchStatus}
            </span>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-500 mb-1">Match UID</h3>
            <code className="px-3 py-1 text-xs font-mono text-zinc-300 bg-zinc-950/60 border border-zinc-850 rounded block select-all">
              {matchId}
            </code>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Toggle Realtime Update */}
          <Button
            type="button"
            onClick={() => setRealtimeEnabled(prev => !prev)}
            className={`${realtimeEnabled ? 'bg-green-500/10 text-green-500 border-green-500/30 hover:bg-green-500/20' : 'bg-zinc-850 hover:bg-zinc-800 text-zinc-400 border-zinc-700'} font-bold uppercase tracking-widest text-xs h-9 border`}
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-2 ${realtimeEnabled ? 'animate-spin' : ''}`} /> {realtimeEnabled ? "Realtime ON" : "Realtime OFF"}
          </Button>

          <Button
            type="button"
            onClick={() => setShowOcrPanel(prev => !prev)}
            className={`${showOcrPanel ? 'bg-brand text-white border-brand hover:bg-brand-hover' : 'bg-zinc-850 hover:bg-zinc-800 text-zinc-300 border-zinc-700'} font-bold uppercase tracking-widest text-xs h-9 border`}
          >
            <Camera className="h-4 w-4 mr-2" /> {showOcrPanel ? "Close OCR Scanner" : "Launch OCR Scanner"}
          </Button>

          <Button
            type="button"
            onClick={() => window.open("http://127.0.0.1:8000/dashboard/", "_blank")}
            className="bg-zinc-850 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 font-bold uppercase tracking-widest text-xs h-9"
          >
            <Camera className="h-4 w-4 mr-2 text-brand" /> OCR Dashboard (Local)
          </Button>

          <Button
            type="button"
            onClick={async () => {
              await performAutosave();
              setToastMsg("🏆 Match Scores Submitted Successfully!");
              setTimeout(() => setToastMsg(""), 3500);
            }}
            className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-widest text-xs h-9 border border-brand/50 shadow-[0_0_15px_rgba(244,63,94,0.3)]"
          >
            <Check className="h-4 w-4 mr-1.5" /> Submit Match Scores
          </Button>

          {matchStatus === 'pending' && (
            <form action={updateMatchStatus}>
              <input type="hidden" name="id" value={matchId} />
              <input type="hidden" name="status" value="active" />
              <Button type="submit" className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold uppercase tracking-widest text-xs h-9">
                <Play className="h-3 w-3 mr-2" /> Start Match
              </Button>
            </form>
          )}
          {matchStatus === 'active' && (
            <form action={updateMatchStatus}>
              <input type="hidden" name="id" value={matchId} />
              <input type="hidden" name="status" value="completed" />
              <Button type="submit" className="bg-green-500 hover:bg-green-600 text-black font-bold uppercase tracking-widest text-xs h-9">
                <CheckCircle className="h-3 w-3 mr-2" /> Complete Match
              </Button>
            </form>
          )}
        </div>
      </div>

      {/* OCR Scanner Panel */}
      {showOcrPanel && (
        <div className="glass-card p-6 border border-brand/30 bg-zinc-900/30 rounded-xl space-y-5 animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="flex justify-between items-center border-b border-zinc-800 pb-3 flex-wrap gap-4">
            <div>
              <h3 className="text-md font-bold uppercase tracking-widest text-white flex items-center gap-2">
                <Camera className="h-4 w-4 text-brand animate-pulse" /> OCR Scanner Dashboard
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                {ocrEngine === "windows"
                  ? "Connecting to local Python PaddleOCR server (127.0.0.1:8000) for deep-learning accuracy with registered rosters matching."
                  : "All processing happens locally in your browser via Tesseract.js (no local server required)."}
              </p>
            </div>

            {/* Mode & Tab selectors */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Scan Mode Toggle */}
              <div className="bg-zinc-950 border border-zinc-850 p-0.5 rounded flex items-center gap-0.5 text-xs font-bold uppercase shrink-0">
                <button
                  type="button"
                  onClick={() => setOcrMode("live")}
                  className={`px-3 py-1 rounded transition-all ${ocrMode === "live"
                      ? "bg-brand text-white"
                      : "text-zinc-400 hover:text-white"
                    }`}
                >
                  Live Overlay
                </button>
                <button
                  type="button"
                  onClick={() => setOcrMode("results")}
                  className={`px-3 py-1 rounded transition-all ${ocrMode === "results"
                      ? "bg-brand text-white"
                      : "text-zinc-400 hover:text-white"
                    }`}
                >
                  Match Results
                </button>
              </div>

              {/* View Tab Selector */}
              <div className="bg-zinc-950 border border-zinc-850 p-0.5 rounded flex items-center gap-0.5 text-xs font-bold uppercase shrink-0">
                <button
                  type="button"
                  onClick={() => setOcrTab("stream")}
                  className={`px-3 py-1 rounded transition-all ${ocrTab === "stream"
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-400 hover:text-white"
                    }`}
                >
                  Stream View
                </button>
                <button
                  type="button"
                  onClick={() => setOcrTab("detected")}
                  className={`px-3 py-1 rounded transition-all relative ${ocrTab === "detected"
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-400 hover:text-white"
                    }`}
                >
                  Detected Cards
                  {Object.keys(detectedTeams).length > 0 && (
                    <span className="absolute -top-1 -right-1.5 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center text-[9px] text-black font-extrabold shadow-[0_0_8px_rgba(34,197,94,0.4)]">
                      {Object.keys(detectedTeams).length}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {ocrTab === "stream" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* File Drag and Drop / Window Capture Controls & Threshold Slider */}
              <div className="flex flex-col gap-4 justify-between">
                <div className="space-y-3.5">
                  {/* Engine Selector */}
                  <div className="bg-zinc-950/40 border border-zinc-850 p-3.5 rounded-xl space-y-2">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Select OCR Engine</span>
                    <div className="grid grid-cols-2 gap-1 p-0.5 bg-zinc-950 rounded border border-zinc-850 text-[10px] font-bold uppercase">
                      <button
                        type="button"
                        onClick={() => setOcrEngine("tesseract")}
                        className={`py-1.5 rounded transition-all ${ocrEngine === "tesseract"
                            ? "bg-zinc-900 text-white"
                            : "text-zinc-400 hover:text-white"
                          }`}
                      >
                        Local Tesseract (Wasm)
                      </button>
                      <button
                        type="button"
                        onClick={() => setOcrEngine("windows")}
                        className={`py-1.5 rounded transition-all ${ocrEngine === "windows"
                            ? "bg-zinc-900 text-white"
                            : "text-zinc-400 hover:text-white"
                          }`}
                      >
                        PaddleOCR (High Accuracy)
                      </button>
                    </div>
                  </div>

                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      if (isCapturingStream) return;
                      e.preventDefault();
                      const file = e.dataTransfer.files[0];
                      if (file && file.type.startsWith("image/")) {
                        handleOcrFileSelect(file);
                      }
                    }}
                    className={`border-2 border-dashed border-zinc-800 rounded-xl p-4 flex flex-col items-center justify-center text-center transition-all ${isCapturingStream
                        ? "opacity-50 cursor-not-allowed bg-zinc-950/20"
                        : "hover:border-brand/40 bg-zinc-950/60 hover:bg-zinc-950 cursor-pointer"
                      }`}
                    onClick={() => {
                      if (!isCapturingStream) {
                        document.getElementById("ocr-file-input")?.click();
                      }
                    }}
                  >
                    <input
                      type="file"
                      id="ocr-file-input"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleOcrFileSelect(file);
                      }}
                      disabled={isCapturingStream}
                    />
                    <Camera className="h-8 w-8 text-zinc-600 mb-2" />
                    <span className="font-bold text-xs text-zinc-300 uppercase tracking-wider">Upload Screenshot</span>
                    <span className="text-[10px] text-zinc-500 mt-0.5">drag & drop or click to browse</span>
                  </div>

                  {/* Screen Stream Capture Button */}
                  <Button
                    type="button"
                    onClick={isCapturingStream ? stopStreamCapture : startStreamCapture}
                    className={`w-full font-bold uppercase tracking-wider text-xs h-11 flex items-center justify-center gap-2 rounded-xl border ${isCapturingStream
                        ? "bg-red-500/10 border-red-500/30 text-red-500 hover:bg-red-500/20"
                        : "bg-brand text-white border-brand hover:bg-brand-hover"
                      }`}
                  >
                    <RefreshCw className={`h-4 w-4 ${isCapturingStream ? 'animate-spin' : ''}`} />
                    {isCapturingStream ? "Stop Window Capture" : "Capture Window (3 FPS)"}
                  </Button>
                </div>

                {/* Threshold & Mask Adjustment */}
                <div className="bg-zinc-950/40 border border-zinc-850 p-4 rounded-xl space-y-3.5">
                  <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider">
                    <span className="text-zinc-400">OCR Threshold</span>
                    <span className="text-brand font-sans">{ocrThreshold}</span>
                  </div>
                  <input
                    type="range"
                    min="40"
                    max="180"
                    value={ocrThreshold}
                    onChange={(e) => setOcrThreshold(parseInt(e.target.value))}
                    className="w-full accent-brand bg-zinc-900 h-1.5 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] text-zinc-500 font-sans">
                    <span>Dim Text (40)</span>
                    <span>Standard (90)</span>
                    <span>Bright Text (180)</span>
                  </div>

                  {/* Live Layout Mask Checkbox Toggle */}
                  <div className="flex items-center gap-2 border-t border-zinc-900/60 pt-2.5">
                    <input
                      type="checkbox"
                      id="ocr-use-mask"
                      checked={useMask}
                      onChange={(e) => setUseMask(e.target.checked)}
                      className="accent-brand rounded bg-zinc-900 border-zinc-800 focus:ring-0 focus:ring-offset-0"
                    />
                    <label htmlFor="ocr-use-mask" className="text-[10px] font-bold text-zinc-400 uppercase cursor-pointer select-none">
                      Apply Live Layout Mask (mask.jpg)
                    </label>
                  </div>
                </div>
              </div>

              {/* Preview and Progress */}
              <div className="border border-zinc-800 bg-zinc-950/40 rounded-xl p-5 flex flex-col justify-between min-h-[220px]">
                {ocrImage ? (
                  <div className="flex-1 flex flex-col justify-between gap-3">
                    <div className="flex-1 flex flex-col items-center justify-center gap-3">
                      <div className="relative max-h-[110px] max-w-[200px] overflow-hidden rounded border border-zinc-850">
                        <img src={ocrImage} alt="OCR Preview" className="object-contain max-h-[110px]" />
                      </div>
                      {ocrProgress ? (
                        <div className="text-center space-y-1.5 w-full">
                          <span className="text-xs text-brand font-bold uppercase tracking-wider animate-pulse flex items-center justify-center gap-1.5">
                            <RefreshCw className="h-3 w-3 animate-spin" /> {ocrProgress}
                          </span>
                          <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-brand h-full rounded-full animate-pulse w-2/3"></div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 w-full">
                          <span className="text-[10px] text-zinc-500 font-sans text-center">
                            {isCapturingStream
                              ? "Streaming active. Leave window open and visible."
                              : "Scan Complete. Adjust threshold slider if characters are misread."}
                          </span>
                          {/* Download debug image button */}
                          <Button
                            type="button"
                            onClick={() => {
                              if (!ocrImage) return;
                              const link = document.createElement("a");
                              link.download = `sb_ocr_debug_${ocrMode}_t${ocrThreshold}.jpg`;
                              link.href = ocrImage;
                              link.click();
                            }}
                            className="bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white text-[9px] uppercase font-bold tracking-widest h-7 px-3 rounded"
                          >
                            Export Debug Image
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Collapsible raw text output debug panel */}
                    <details className="group border border-zinc-850 rounded-lg bg-zinc-950/20 overflow-hidden shrink-0">
                      <summary className="list-none flex justify-between items-center p-2 text-[9px] font-bold text-zinc-400 uppercase cursor-pointer select-none hover:bg-zinc-900/40">
                        <span>Show Scanned Raw Text (Debug)</span>
                        <span className="transition-transform group-open:rotate-180">▼</span>
                      </summary>
                      <div className="p-2 border-t border-zinc-850 bg-zinc-950 text-[9px] font-mono text-zinc-300 max-h-[100px] overflow-y-auto whitespace-pre-wrap">
                        {ocrDebugText || "No raw text detected yet."}
                      </div>
                    </details>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-zinc-700">
                    <Camera className="h-7 w-7 mb-2" />
                    <span className="text-xs uppercase font-bold tracking-wider">No Screenshot Loaded</span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Detected Cards Feed Tab */
            <div className="border border-zinc-800 bg-zinc-950/60 rounded-xl p-5 min-h-[220px] flex flex-col gap-4 max-h-[400px] overflow-y-auto">
              <div className="flex justify-between items-center border-b border-zinc-900 pb-2">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Realtime OCR Detected Roster Feed</span>
                <span className="text-xs text-zinc-500">{Object.keys(detectedTeams).length} teams detected</span>
              </div>
              {Object.keys(detectedTeams).length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-zinc-700 italic text-sm py-12">
                  <Camera className="h-8 w-8 mb-2 animate-bounce text-zinc-800" />
                  No teams or players detected in the current capture yet. Start scanning to view live cards.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(detectedTeams).map(([teamId, team]) => (
                    <div key={teamId} className="bg-zinc-900/80 border border-zinc-850 p-4 rounded-xl flex flex-col gap-3 transition-all hover:border-brand/40 shadow-sm">
                      <div className="flex justify-between items-center border-b border-zinc-800/60 pb-2">
                        <span className="font-bold text-white text-xs uppercase tracking-wider truncate max-w-[160px]" title={team.teamName}>
                          {team.teamName}
                        </span>
                        <span className="bg-brand/10 border border-brand/20 text-brand text-[9px] px-2 py-0.5 rounded font-extrabold uppercase tracking-wide">
                          Slot Roster
                        </span>
                      </div>
                      <div className="space-y-2">
                        {team.players.map((player, pIdx) => (
                          <div key={pIdx} className="flex justify-between items-center text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`w-2 h-2 rounded-full ${player.alive ? 'bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]' : 'bg-zinc-600 animate-pulse'}`} />
                              <span className="text-zinc-300 font-sans truncate font-medium" title={player.playerName}>
                                {player.playerName}
                              </span>
                            </div>
                            <span className="font-bold text-zinc-400 font-sans bg-zinc-950 px-2 py-0.5 border border-zinc-850 rounded text-[10px]">
                              {player.kills} Kills
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Search Input */}
      <div className="glass-card p-4 border border-zinc-800 rounded-xl flex items-center gap-3">
        <div className="flex-1 relative">
          <Input
            type="text"
            placeholder="Search by player name or team..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-950 border-zinc-700 pl-10 text-white placeholder-zinc-500 focus:border-brand h-10"
          />
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
            <Search className="w-5 h-5" />
          </div>
        </div>
        {searchQuery && (
          <Button
            type="button"
            onClick={() => setSearchQuery("")}
            className="bg-zinc-850 hover:bg-zinc-800 text-zinc-300 font-bold uppercase tracking-wider text-xs h-10 px-4"
          >
            <X className="h-4 w-4 mr-2" /> Clear
          </Button>
        )}
      </div>

      <form action={onSubmitAction} className="glass-card p-6 border border-zinc-800 rounded-xl space-y-6">
        <input type="hidden" name="match_id" value={matchId} />
        <input type="hidden" name="team_ids" value={sortedTeams.map(t => t.id).join(",")} />

        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-zinc-800 pb-4">
            <div className="flex items-center gap-3.5">
              <h2 className="text-lg font-bold uppercase tracking-widest text-white">Bulk Score Entry</h2>
              {autosaveStatus === "saving" && (
                <span className="text-xs text-yellow-500 font-sans animate-pulse font-bold tracking-wider">Autosaving...</span>
              )}
              {autosaveStatus === "saved" && (
                <span className="text-xs text-green-500 font-sans font-bold tracking-wider">All changes autosaved</span>
              )}
              {autosaveStatus === "error" && (
                <span className="text-xs text-red-500 font-sans font-bold tracking-wider">Autosave failed!</span>
              )}
            </div>
            <Button type="submit" disabled={isSaving} className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider h-9 disabled:opacity-50">
              <Save className="h-4 w-4 mr-2" /> {isSaving ? "Saving..." : "Save All Scores"}
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {sortedTeams.map(team => {
              const teamPlayers = players.filter(p => p.tournament_team_id === team.id);
              const stats = calculateTeamStats(team.id);
              const matchesSearch = !searchQuery.trim() ||
                team.team_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                teamPlayers.some(p => p.player_name.toLowerCase().includes(searchQuery.toLowerCase()));

              return (
                <div
                  key={team.id}
                  className={`p-5 rounded-xl border flex flex-col justify-between gap-5 transition-all ${
                    !matchesSearch ? "hidden" : team.is_disqualified ? "bg-red-950/20 border-red-900/50" : "bg-zinc-900/50 border-zinc-800"
                  }`}
                >
                  {/* Card Header: Slot, Team Name, Stats summary */}
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-3.5">
                    <div className="flex items-center gap-2 min-w-0">
                      {team.is_disqualified ? (
                        <span className="bg-red-600 text-white font-bold text-xs px-2.5 py-1 rounded shrink-0 uppercase tracking-wider" title={team.disqualification_reason || "Disqualified"}>
                          Disqualified
                        </span>
                      ) : team.room_slot ? (
                        <span className="bg-brand text-white font-bold text-xs px-2.5 py-1 rounded shrink-0">Slot {team.room_slot}</span>
                      ) : null}
                      <h3 className={`font-bold text-base uppercase tracking-wider truncate ${team.is_disqualified ? 'line-through text-zinc-400' : 'text-white'}`} title={team.team_name}>
                        {team.team_name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="bg-zinc-950 border border-zinc-800 rounded px-2.5 py-1 flex items-center gap-1.5 text-xs font-bold text-white">
                        <span>K:</span>
                        <span className="text-zinc-300">{stats.totalKills}</span>
                        <input type="hidden" name={`kills_${team.id}`} value={stats.totalKills} />
                      </div>
                      <div className="bg-brand/10 border border-brand/20 rounded px-2.5 py-1 flex items-center gap-1.5 text-xs font-bold text-brand">
                        <span>PTS:</span>
                        <span>{stats.points}</span>
                        <input type="hidden" name={`points_${team.id}`} value={stats.points} />
                      </div>
                    </div>
                  </div>

                  {team.is_disqualified && (
                    <div className="p-2.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold rounded-lg text-center font-sans">
                      Disqualified Team — Score Entry Disabled
                    </div>
                  )}

                  {/* Placement & Team Actions */}
                  <div className="flex items-center justify-between gap-4 py-1">
                    <div className="flex items-center gap-2.5">
                      <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Placement</label>
                      <select
                        name={`placement_${team.id}`}
                        disabled={team.is_disqualified}
                        className="w-20 h-10 text-center font-bold text-sm bg-zinc-950 border border-zinc-700 rounded text-white focus:outline-none focus:border-brand disabled:opacity-40 disabled:cursor-not-allowed"
                        value={scores[team.id]?.placement?.toString() || ""}
                        onChange={(e) => handlePlacementChange(team.id, e.target.value)}
                      >
                        <option value="">-</option>
                        {Array.from({ length: Math.max(teams.length, 25) }).map((_, i) => {
                          const pVal = i + 1;
                          const isTaken = Object.entries(scores).some(([tId, s]) => tId !== team.id && s.placement === pVal);
                          return (
                            <option key={pVal} value={pVal.toString()} disabled={isTaken}>
                              {pVal}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={team.is_disqualified}
                        onClick={() => handleToggleTeamAlive(team.id, true)}
                        className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white rounded transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Revive
                      </button>
                      <button
                        type="button"
                        disabled={team.is_disqualified}
                        onClick={() => handleToggleTeamAlive(team.id, false)}
                        className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-red-400 rounded transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Kill
                      </button>
                    </div>
                  </div>

                  {/* Penalty Control Section */}
                  <div className="bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-[11px] font-bold uppercase tracking-wider text-red-400 flex items-center gap-1">
                        <span>Penalty Pts</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          name={`penalty_points_${team.id}`}
                          min={0}
                          disabled={team.is_disqualified}
                          className="w-16 h-8 text-center font-bold text-xs bg-zinc-900 border-zinc-700 text-red-400 focus:border-red-500 disabled:opacity-40"
                          placeholder="0"
                          value={penalties[team.id]?.points ?? ""}
                          onChange={(e) => handlePenaltyChange(team.id, e.target.value)}
                        />
                        <span className="text-[10px] text-zinc-500 font-mono font-bold">PTS DEDUCTED</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="hidden"
                        name={`penalty_reason_${team.id}`}
                        value={penalties[team.id]?.reason || ""}
                      />
                      <select
                        disabled={team.is_disqualified}
                        className="flex-1 h-8 text-xs font-sans bg-zinc-900 border border-zinc-700 rounded text-zinc-300 focus:outline-none focus:border-red-500 disabled:opacity-40"
                        value={penalties[team.id]?.reason || ""}
                        onChange={(e) => handlePenaltyChange(team.id, (penalties[team.id]?.points ?? "").toString(), e.target.value)}
                      >
                        <option value="">-- Select Penalty Reason --</option>
                        <option value="Violating Tournament Rules">Violating Tournament Rules</option>
                        <option value="Late Room Join">Late Room Join (-2 pts)</option>
                        <option value="Unregistered Substitute / Roster Breach">Unregistered Sub / Roster Breach (-5 pts)</option>
                        <option value="Map Glitch / Bug Exploitation">Map Glitch / Bug Exploitation (-10 pts)</option>
                        <option value="Toxic Chat / Teaming Infraction">Toxic Chat / Teaming (-5 pts)</option>
                        <option value="Custom Violation">Custom Violation</option>
                      </select>
                    </div>
                  </div>

                  {/* Player Roster status in 2x2 sub-grid */}
                  {teamPlayers.length > 0 && (
                    <div className="pt-3.5 border-t border-zinc-800/50 space-y-2.5 mt-auto">
                      <span className="text-xs text-zinc-500 uppercase tracking-widest font-bold font-sans block">Roster & Status</span>

                      <div className="grid grid-cols-2 gap-2.5">
                        {teamPlayers.map(p => {
                          const isAlive = alivePlayers[p.id] !== false && !team.is_disqualified && !p.is_disqualified;
                          const isQueryMatched = searchQuery.trim() !== "" && p.player_name.toLowerCase().includes(searchQuery.toLowerCase());
                          return (
                            <div
                              key={p.id}
                              className={`p-3 rounded border flex flex-col justify-between gap-2.5 transition-all ${isQueryMatched
                                  ? "bg-brand/10 border-brand shadow-[0_0_10px_rgba(230,0,40,0.2)]"
                                  : "bg-zinc-950 border-zinc-900/60"
                                }`}
                            >
                              <div className="flex items-center justify-between gap-1.5 min-w-0">
                                <span className={`text-xs font-bold truncate ${p.is_disqualified || team.is_disqualified ? 'line-through text-zinc-500' : isQueryMatched ? 'text-white underline decoration-brand decoration-2' : 'text-zinc-300'}`} title={p.player_name}>
                                  {p.player_name}
                                </span>
                                <button
                                  type="button"
                                  disabled={team.is_disqualified || p.is_disqualified}
                                  onClick={() => handleTogglePlayerAlive(p.id, !isAlive)}
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider transition-all border shrink-0 ${
                                    p.is_disqualified || team.is_disqualified
                                      ? "bg-zinc-900 border-zinc-850 text-red-500 line-through cursor-not-allowed"
                                      : isAlive
                                      ? "bg-green-950/40 border-green-500/30 text-green-400 hover:bg-green-900/20"
                                      : "bg-zinc-900 border-zinc-850 text-zinc-500 line-through"
                                  }`}
                                >
                                  {p.is_disqualified || team.is_disqualified ? "DQ" : isAlive ? "Alive" : "Dead"}
                                </button>
                              </div>

                              <div className="flex items-center justify-between gap-2 border-t border-zinc-900 pt-2">
                                <span className="text-xs text-zinc-500 font-bold uppercase">Kills</span>
                                <Input
                                  type="number"
                                  name={`player_kill_${team.id}_${p.id}`}
                                  min={0}
                                  disabled={team.is_disqualified || p.is_disqualified}
                                  className={`w-16 h-8 text-sm font-bold text-center bg-zinc-900 border-zinc-700 px-1 shrink-0 ${!isAlive || team.is_disqualified || p.is_disqualified ? "opacity-50 cursor-not-allowed bg-zinc-950/40" : ""
                                    }`}
                                  placeholder="0"
                                  value={scores[team.id]?.playerKills?.[p.id] || ""}
                                  onChange={(e) => handleKillChange(team.id, p.id, e.target.value)}
                                  readOnly={!isAlive || team.is_disqualified || p.is_disqualified}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {matchingTeamsCount === 0 && sortedTeams.length > 0 && (
            <div className="text-center py-12 text-zinc-500 font-sans italic text-base">
              No matching players or teams found.
            </div>
          )}

          {sortedTeams.length === 0 && (
            <div className="text-center py-8 text-zinc-500 font-sans italic text-sm">
              No verified teams found for this tournament.
            </div>
          )}
        </div>
      </form>
      {/* Hidden elements for browser screen capture stream processing */}
      <video ref={videoRef} className="hidden" muted playsInline />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
