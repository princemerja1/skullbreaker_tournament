import { createServiceClient } from "@/lib/supabase/server";

/**
 * Subscribes to a Supabase Realtime topic, dispatches a broadcast event once
 * SUBSCRIBED, flushes briefly, and removes the channel to prevent leaks.
 */
export async function sendRealtimeBroadcast(
  channelName: string,
  event: string,
  payload: Record<string, unknown>,
  timeoutMs = 2500
): Promise<void> {
  try {
    const supabase = createServiceClient();
    const channel = supabase.channel(channelName);

    await new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        supabase.removeChannel(channel).catch(() => {});
        resolve();
      };

      const timer = setTimeout(finish, timeoutMs);

      channel.subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          try {
            await channel.send({
              type: "broadcast",
              event,
              payload,
            });
          } catch (err) {
            console.error(`[realtime-broadcast] Failed sending '${event}' on '${channelName}':`, err);
          } finally {
            setTimeout(finish, 200);
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          finish();
        }
      });
    });
  } catch (err) {
    console.error(`[realtime-broadcast] Error on '${channelName}':`, err);
  }
}
