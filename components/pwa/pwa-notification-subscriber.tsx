"use client";

import { useEffect, useRef } from "react";
import { createBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/auth-context";
import {
  isNotificationSupported,
  sendLocalPwaNotification,
  type NotificationPayload,
} from "@/lib/pwa-notifications";

/**
 * PwaNotificationSubscriber
 *
 * Listens to Supabase Realtime Broadcast channels for:
 *   - admin-broadcast-alerts     → admin-only OS notifications (new team registrations, auto-verifications)
 *   - user-broadcast-alerts-{uid} → user-specific OS notifications (payment verified/rejected, room credentials)
 *
 * Stateless: No database rows are created or read. Delivery relies entirely on
 * Supabase Realtime Broadcast + Service Worker showNotification.
 */
export function PwaNotificationSubscriber() {
  const { user, isSuperAdmin, orgRoles } = useAuth();
  const channelsRef = useRef<ReturnType<ReturnType<typeof createBrowserClient>["channel"]>[]>([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    // Must support notifications and have a logged-in user
    if (!isNotificationSupported() || !user) return;

    const supabase = createBrowserClient();

    const handleBroadcast = (payload: any) => {
      if (!mountedRef.current) return;

      const data = payload?.payload;
      if (!data) return;

      // De-duplicate using localStorage (stateless — no DB rows)
      const dedupKey = `skb_notif_${data.id}`;
      if (typeof window !== "undefined") {
        if (localStorage.getItem(dedupKey)) return;
        localStorage.setItem(dedupKey, "1");

        // Auto-clean old de-dup keys after 24h
        setTimeout(() => {
          try { localStorage.removeItem(dedupKey); } catch (_) {}
        }, 86_400_000);
      }

      // Map broadcast types to urgency levels
      let urgency: NotificationPayload["urgency"] = "normal";
      if (data.type === "room_credentials") urgency = "critical";
      else if (
        data.type === "team_approved" ||
        data.type === "team_rejected" ||
        data.type === "verify_team_pending"
      ) urgency = "high";

      sendLocalPwaNotification({
        title: data.title || "SkullBreaker Alert",
        body: data.message || "",
        link: data.link || "/profile",
        tag: `skb-${data.type}-${data.id}`,
        urgency,
        actions: [
          { action: "open", title: "View Details" },
          { action: "close", title: "Dismiss" },
        ],
      });
    };

    // ─── Global broadcast channel (News, Announcements) ────────────
    const globalChannel = supabase
      .channel("global-broadcast-alerts")
      .on("broadcast", { event: "new_notification" }, handleBroadcast)
      .subscribe();

    channelsRef.current.push(globalChannel);

    // ─── User-specific channel ───────────────────────────────────
    const userChannel = supabase
      .channel(`user-broadcast-alerts-${user.id}`)
      .on("broadcast", { event: "new_notification" }, handleBroadcast)
      .subscribe();

    channelsRef.current.push(userChannel);

    // ─── Admin channel (only for super admins and org admins) ────
    const isAdmin = isSuperAdmin || orgRoles.length > 0;
    if (isAdmin) {
      const adminChannel = supabase
        .channel("admin-broadcast-alerts")
        .on("broadcast", { event: "new_notification" }, handleBroadcast)
        .subscribe();

      channelsRef.current.push(adminChannel);
    }

    return () => {
      mountedRef.current = false;
      channelsRef.current.forEach((ch) => {
        try { supabase.removeChannel(ch); } catch (_) {}
      });
      channelsRef.current = [];
    };
  }, [user, isSuperAdmin, orgRoles]);

  // Render nothing — this is a pure side-effect component
  return null;
}
