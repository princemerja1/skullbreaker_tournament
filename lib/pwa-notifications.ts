/**
 * SkullBreaker Esports - PWA Stateless Notification Helpers
 * Handles browser permission requests, Service Worker OS push notifications, and sound effects without storing database rows.
 */

export type NotificationPayload = {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  link?: string;
  tag?: string;
  urgency?: "normal" | "high" | "critical";
  actions?: Array<{ action: string; title: string }>;
};

/**
 * Check if the browser or PWA supports Web Notifications
 */
export function isNotificationSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

/**
 * Get current notification permission status ('granted' | 'denied' | 'default')
 */
export function getNotificationPermission(): NotificationPermission {
  if (!isNotificationSupported()) return "denied";
  return Notification.permission;
}

/**
 * Request system notification permission from the user
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) return "denied";

  if (Notification.permission === "granted") {
    return "granted";
  }

  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch (err) {
    console.error("[PWA Notifications] Failed to request permission:", err);
    return Notification.permission;
  }
}

/**
 * Send an OS-level PWA Push Notification via the registered Service Worker
 * (Stateless: No database insertion)
 */
export async function sendLocalPwaNotification(payload: NotificationPayload): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== "granted") {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    if (!registration) return false;

    const title = payload.title || "SkullBreaker Alert";
    const options: NotificationOptions & { vibrate?: number[]; actions?: Array<{ action: string; title: string }> } = {
      body: payload.body,
      icon: payload.icon || "/SkullBreaker.webp",
      badge: payload.badge || "/SB.webp?v=2",
      tag: payload.tag || `skb-${Date.now()}`,
      vibrate: payload.urgency === "critical" ? [200, 100, 200, 100, 200] : [100, 50, 100],
      data: {
        link: payload.link || "/profile",
        timestamp: Date.now(),
      },
      actions: payload.actions || [
        { action: "open", title: "View Details" },
        { action: "close", title: "Dismiss" },
      ],
    };

    // Trigger OS notification via Service Worker
    await registration.showNotification(title, options);

    // Play subtle audio chime for critical alerts (e.g. Room ID/Pass or Admin Alert)
    if (payload.urgency === "critical" && typeof window !== "undefined") {
      try {
        const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3");
        audio.volume = 0.6;
        audio.play().catch(() => {});
      } catch (_) {}
    }

    return true;
  } catch (err) {
    console.error("[PWA Notifications] Error showing notification:", err);
    return false;
  }
}
