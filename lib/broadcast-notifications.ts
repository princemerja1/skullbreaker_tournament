import { createServiceClient } from "@/lib/supabase/server";

interface BroadcastPayload {
  target: "admin" | "user" | "global";
  userId?: string;
  title: string;
  message: string;
  type: string;
  link?: string;
}

export async function broadcastNotification({
  target,
  userId,
  title,
  message,
  type,
  link,
}: BroadcastPayload) {
  try {
    const supabase = createServiceClient();
    const channelName =
      target === "admin"
        ? "admin-broadcast-alerts"
        : target === "global"
        ? "global-broadcast-alerts"
        : `user-broadcast-alerts-${userId}`;

    console.log(`Attempting to broadcast notification to channel: ${channelName}`);
    const channel = supabase.channel(channelName);

    await new Promise<void>((resolve) => {
      const timeout = setTimeout(() => {
        console.warn(`Broadcast timeout on channel: ${channelName}`);
        supabase.removeChannel(channel);
        resolve(); // Resolve anyway to avoid blocking thread
      }, 5000);

      channel.subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          try {
            await channel.send({
              type: "broadcast",
              event: "new_notification",
              payload: {
                id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2),
                title,
                message,
                type,
                link,
                created_at: new Date().toISOString(),
              },
            });
            console.log(`Successfully broadcasted to ${channelName}`);
          } catch (err) {
            console.error(`Failed to send broadcast on channel ${channelName}:`, err);
          } finally {
            clearTimeout(timeout);
            // Delay 1.5 seconds to allow WebSocket to flush transmission
            setTimeout(() => {
              supabase.removeChannel(channel);
              resolve();
            }, 1500);
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error(`Failed to subscribe to channel ${channelName} for broadcast: ${status}`);
          clearTimeout(timeout);
          supabase.removeChannel(channel);
          resolve();
        }
      });
    });
  } catch (err) {
    console.error("Error in broadcastNotification helper:", err);
  }
}
