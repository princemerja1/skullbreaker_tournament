import { createClient } from "@/lib/supabase/server";
import { LiveStreamSettings } from "@/components/admin/live-stream-settings";
import { HeroVideoSettings } from "@/components/admin/hero-video-settings";
import { PlatformUpiSettings } from "@/components/admin/platform-upi-settings";
import { PlatformWhatsAppSettings } from "@/components/admin/platform-whatsapp-settings";
import { Settings2, Shield, Palette, CreditCard, MessageSquare } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();

  const [
    liveStreamContentRes,
    liveStreamActiveRes,
    heroVideoContentRes,
    upiContentRes,
    whatsappContentRes
  ] = await Promise.all([
    supabase
      .from("content")
      .select("content")
      .eq("slug", "home-live-stream")
      .single(),
    supabase
      .from("content")
      .select("content")
      .eq("slug", "home-live-stream-active")
      .single(),
    supabase
      .from("content")
      .select("content")
      .eq("slug", "home-hero-video")
      .single(),
    supabase
      .from("content")
      .select("content")
      .eq("slug", "platform-upi-id")
      .maybeSingle(),
    supabase
      .from("content")
      .select("content")
      .eq("slug", "platform-whatsapp-number")
      .maybeSingle()
  ]);

  const liveStreamContent = liveStreamContentRes.data;
  const liveStreamActive = liveStreamActiveRes.data;
  const heroVideoContent = heroVideoContentRes.data;

  const currentLiveLink = liveStreamContent?.content || "";
  const isLiveActive = liveStreamActive?.content === "true";
  const currentHeroVideo = heroVideoContent?.content || "";
  const currentPlatformUpi = upiContentRes?.data?.content || "princemerja@yesfam";
  const currentPlatformWhatsApp = whatsappContentRes?.data?.content || "919724768500";

  return (
    <div className="p-6 md:p-10 w-full">
      <div className="mb-10 flex items-center gap-3">
        <Settings2 className="h-8 w-8 text-brand" />
        <div>
          <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Platform Settings</h1>
          <p className="text-zinc-400 font-sans mt-2">Manage global configurations and integrations for the CHARUSAT SPOURAL platform.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Support & Contact Configurations */}
        <section className="space-y-6">
          <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
            <MessageSquare className="h-5 w-5 text-zinc-500" />
            <h2 className="text-lg font-bold uppercase tracking-widest text-zinc-300">Support & Communication</h2>
          </div>
          <PlatformWhatsAppSettings initialPhone={currentPlatformWhatsApp} />
        </section>

        {/* Payment & UPI Configurations */}
        <section className="space-y-6">
          <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
            <CreditCard className="h-5 w-5 text-zinc-500" />
            <h2 className="text-lg font-bold uppercase tracking-widest text-zinc-300">Payment & Gateways</h2>
          </div>
          <PlatformUpiSettings initialUpiId={currentPlatformUpi} />
        </section>

        {/* Media & Integrations */}
        <section className="space-y-6 pt-4">
          <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
            <Palette className="h-5 w-5 text-zinc-500" />
            <h2 className="text-lg font-bold uppercase tracking-widest text-zinc-300">Media & Content</h2>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HeroVideoSettings initialLink={currentHeroVideo} />
            <LiveStreamSettings initialLink={currentLiveLink} initialActive={isLiveActive} />
          </div>
        </section>

        {/* Security & Access (Placeholder) */}
        <section className="space-y-6 pt-6">
          <div className="flex items-center gap-2 border-b border-zinc-800 pb-2">
            <Shield className="h-5 w-5 text-zinc-500" />
            <h2 className="text-lg font-bold uppercase tracking-widest text-zinc-300">Security & Access</h2>
          </div>
          <div className="glass-card p-6 border border-zinc-800 bg-zinc-950/50">
            <p className="text-zinc-500 font-sans mb-4">
              Role-based access control and API keys will be managed here in future updates. Currently, all authenticated admins have full access.
            </p>
            <div className="flex items-center justify-between p-4 bg-zinc-900 rounded-lg border border-zinc-800">
              <div>
                <h4 className="text-sm font-bold text-white uppercase tracking-widest">Two-Factor Authentication</h4>
                <p className="text-xs text-zinc-400 mt-1">Require 2FA for all admin accounts</p>
              </div>
              <div className="w-10 h-5 bg-zinc-700 rounded-full relative opacity-50 cursor-not-allowed">
                <div className="w-4 h-4 bg-zinc-400 rounded-full absolute left-0.5 top-0.5"></div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
