"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { 
  Bell, 
  Check, 
  CheckCheck, 
  X, 
  Clock, 
  Trash2, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle,
  Info
} from "lucide-react";

interface Notification {
  id: string;
  user_id: string | null;
  team_id: string | null;
  is_admin: boolean;
  title: string;
  message: string;
  type: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

interface ToastMessage {
  id: string;
  title: string;
  message: string;
  type: string;
}

export function NotificationCenter() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<string>("default");
  const [isAdmin, setIsAdmin] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const supabase = useMemo(() => createBrowserClient(), []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Initialize Service Worker and retrieve native notification permissions
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermissionStatus(Notification.permission);
    }
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js")
        .then((reg) => {
          console.log("Service Worker registered successfully:", reg);
          setSwRegistration(reg);
        })
        .catch((err) => {
          console.error("Service Worker registration failed:", err);
        });
    }
  }, []);

  // Request system notification permissions
  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
      console.warn("This browser does not support system notifications.");
      return;
    }
    
    try {
      const permission = await Notification.requestPermission();
      setPermissionStatus(permission);
    } catch (err) {
      console.error("Failed to request notification permission:", err);
    }
  };

  // Trigger system OS-level notifications (PC and Mobile bar)
  const triggerSystemNotification = (notif: Notification) => {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      const title = notif.title;
      const options = {
        body: notif.message,
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        tag: notif.id,
        data: {
          link: notif.link || "/"
        }
      };

      if (swRegistration) {
        swRegistration.showNotification(title, options)
          .catch(err => {
            console.error("Failed to show notification via Service Worker:", err);
            // Fallback to standard native Notification
            new Notification(title, options);
          });
      } else {
        try {
          const nativeNotif = new Notification(title, options);
          nativeNotif.onclick = () => {
            window.focus();
            if (notif.link) {
              router.push(notif.link);
            }
            markAsRead(notif.id);
          };
        } catch (err) {
          console.error("Failed to show standard native notification:", err);
        }
      }
    }
  };

  // Initialize session and check if user has admin privileges
  useEffect(() => {
    let active = true;

    async function initSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;
      setSession(session);

      if (session?.user) {
        // Query if user has an admin role
        try {
          const { data: roleData } = await supabase
            .from("admin_roles")
            .select("role")
            .eq("user_id", session.user.id)
            .maybeSingle();
            
          if (active) {
            setIsAdmin(!!roleData);
          }
        } catch (err) {
          console.error("Error checking admin status:", err);
        }
      }
    }

    initSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      setSession(session);
      if (session?.user) {
        try {
          const { data: roleData } = await supabase
            .from("admin_roles")
            .select("role")
            .eq("user_id", session.user.id)
            .maybeSingle();
            
          if (active) {
            setIsAdmin(!!roleData);
          }
        } catch (err) {
          console.error("Error checking admin status:", err);
        }
      } else {
        setIsAdmin(false);
        setNotifications([]);
        setUnreadCount(0);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase.auth]);

  // Set up real-time transient Broadcast subscriptions when user is authenticated
  useEffect(() => {
    if (!session?.user) return;

    // Helper handler for incoming notifications
    const handleIncomingNotification = (payload: any) => {
      console.log("Realtime broadcast message received:", payload);
      const newNotif = payload.payload as Notification;
      setNotifications(prev => [newNotif, ...prev]);
      setUnreadCount(prev => prev + 1);
      triggerToast(newNotif);
      triggerSystemNotification(newNotif);
    };

    // 1. Subscribe to User-specific notifications
    const userChannelId = `user-broadcast-alerts-${session.user.id}`;
    console.log(`Subscribing to User Broadcast Channel: ${userChannelId}`);
    const userChannel = supabase.channel(userChannelId)
      .on(
        "broadcast",
        { event: "new_notification" },
        (payload) => {
          handleIncomingNotification(payload);
        }
      )
      .subscribe((status) => {
        console.log(`User channel subscription status (${userChannelId}):`, status);
      });

    // 2. Subscribe to Admin-wide notifications if user is admin
    let adminChannel: any = null;
    if (isAdmin) {
      const adminChannelId = "admin-broadcast-alerts";
      console.log(`Subscribing to Admin Broadcast Channel: ${adminChannelId}`);
      adminChannel = supabase.channel(adminChannelId)
        .on(
          "broadcast",
          { event: "new_notification" },
          (payload) => {
            handleIncomingNotification(payload);
          }
        )
        .subscribe((status) => {
          console.log(`Admin channel subscription status (${adminChannelId}):`, status);
        });
    }

    return () => {
      console.log("Unsubscribing from Realtime Broadcast channels...");
      supabase.removeChannel(userChannel);
      if (adminChannel) {
        supabase.removeChannel(adminChannel);
      }
    };
  }, [session?.user?.id, isAdmin, supabase]);

  const triggerToast = (notif: Notification) => {
    const newToast = {
      id: notif.id,
      title: notif.title,
      message: notif.message,
      type: notif.type,
    };
    setToasts(prev => [...prev, newToast]);

    // Auto-remove toast after 4.5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== newToast.id));
    }, 4500);
  };

  // In-memory notifications state modifiers (no database operations)
  const markAsRead = (id: string) => {
    setNotifications(prev => 
      prev.map(n => n.id === id ? { ...n, is_read: true } : n)
    );
    setUnreadCount(prev => Math.max(0, prev - 1));
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const deleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering details click
    const filtered = notifications.filter(n => n.id !== id);
    setNotifications(filtered);
    setUnreadCount(filtered.filter(n => !n.is_read).length);
  };

  const handleNotificationClick = (notif: Notification) => {
    setIsOpen(false);
    if (!notif.is_read) {
      markAsRead(notif.id);
    }
    if (notif.link) {
      router.push(notif.link);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 6000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${Math.floor(diffMins / 60)}h ago`;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "verify_team_auto":
      case "team_approved":
        return <CheckCircle2 className="h-5 w-5 text-green-500 drop-shadow-[0_0_6px_rgba(34,197,94,0.3)]" />;
      case "verify_team_pending":
        return <Clock className="h-5 w-5 text-yellow-500 drop-shadow-[0_0_6px_rgba(234,179,8,0.3)]" />;
      case "team_rejected":
        return <ShieldAlert className="h-5 w-5 text-red-500 drop-shadow-[0_0_6px_rgba(239,68,68,0.3)]" />;
      default:
        return <Info className="h-5 w-5 text-zinc-400" />;
    }
  };

  if (!session?.user) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 rounded-full border border-zinc-900 bg-zinc-950 hover:bg-zinc-900 text-zinc-400 hover:text-white transition-all duration-300 ease-out hover:border-brand/40 shadow-lg group focus:outline-none"
        aria-label="View notifications"
      >
        <Bell className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white ring-4 ring-black shadow-[0_0_10px_rgba(244,63,94,0.6)] animate-pulse">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Card */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-xl border border-zinc-800 bg-black/95 backdrop-blur-xl shadow-2xl z-50 overflow-hidden animate-fade-in-up origin-top-right">
          {/* Permission Prompt Banner */}
          {permissionStatus !== "granted" && (
            <div className="px-5 py-4 bg-brand/10 border-b border-brand/20 flex flex-col gap-2 relative">
              <p className="text-xs font-bold uppercase tracking-wider text-brand">Enable System Alerts</p>
              <p className="text-xs font-sans text-zinc-400 leading-normal">
                Receive team status alerts in your mobile notification bar and PC system notification tray.
              </p>
              <button
                onClick={requestNotificationPermission}
                className="w-full py-2 px-3 bg-brand hover:bg-brand/90 text-white font-bold text-xs uppercase tracking-wider rounded-lg transition-colors focus:outline-none cursor-pointer"
              >
                Enable Notifications
              </button>
            </div>
          )}

          <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-900 bg-zinc-950/50">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold uppercase tracking-widest text-white">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-brand/10 text-brand border border-brand/20">
                  {unreadCount} New
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button 
                onClick={markAllAsRead}
                className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500 hover:text-brand transition-colors focus:outline-none"
              >
                <CheckCheck className="h-3 w-3" /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[360px] overflow-y-auto divide-y divide-zinc-900/60 custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <Bell className="h-10 w-10 text-zinc-700 mb-3 stroke-[1.5]" />
                <p className="text-sm font-bold uppercase tracking-wider text-zinc-500">Inbox Clean</p>
                <p className="text-xs text-zinc-600 mt-1 font-sans">No notifications at the moment.</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`flex gap-3.5 p-4.5 transition-all duration-300 hover:bg-zinc-950/80 cursor-pointer relative group ${
                    !notif.is_read ? "bg-zinc-950/40 border-l-2 border-brand" : ""
                  }`}
                >
                  <div className="mt-0.5 flex-shrink-0">
                    {getIcon(notif.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-xs font-bold uppercase tracking-wider truncate transition-colors ${
                        !notif.is_read ? "text-white" : "text-zinc-400 group-hover:text-white"
                      }`}>
                        {notif.title}
                      </p>
                      <span className="text-[10px] font-sans text-zinc-500 flex-shrink-0">
                        {formatTimeAgo(notif.created_at)}
                      </span>
                    </div>
                    <p className={`text-xs font-sans mt-1 leading-relaxed ${
                      !notif.is_read ? "text-zinc-300" : "text-zinc-500"
                    }`}>
                      {notif.message}
                    </p>
                  </div>
                  
                  {/* Action buttons (always present on hover) */}
                  <div className="absolute right-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1.5 bg-black/80 backdrop-blur-md p-1.5 rounded-lg border border-zinc-900">
                    {!notif.is_read && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(notif.id);
                        }}
                        className="p-1 rounded text-zinc-500 hover:text-green-500 transition-colors focus:outline-none"
                        title="Mark as read"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      onClick={(e) => deleteNotification(notif.id, e)}
                      className="p-1 rounded text-zinc-500 hover:text-red-500 transition-colors focus:outline-none"
                      title="Delete notification"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Floating Toast Notification Stack */}
      <div className="fixed top-6 right-6 z-[99999] flex flex-col gap-3 w-80 sm:w-96 max-w-[calc(100vw-3rem)] pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3.5 p-4 rounded-xl border border-zinc-800 bg-zinc-950/90 backdrop-blur-xl shadow-[0_4px_30px_rgba(0,0,0,0.8),0_0_20px_rgba(244,63,94,0.1)] animate-slide-in overflow-hidden relative group/toast"
          >
            {/* Glowing active left bar */}
            <span className="absolute left-0 top-0 bottom-0 w-1 bg-brand" />

            <div className="mt-0.5">
              {getIcon(toast.type)}
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-white">
                {toast.title}
              </p>
              <p className="text-xs font-sans text-zinc-300 mt-1 leading-relaxed">
                {toast.message}
              </p>
            </div>

            <button
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="text-zinc-500 hover:text-white p-1 transition-colors focus:outline-none"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
