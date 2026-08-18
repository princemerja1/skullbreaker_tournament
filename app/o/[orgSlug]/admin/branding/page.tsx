import Link from "next/link";
import { getOrgAdminContext } from "@/lib/org-guard";
import { Palette, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { updateOrgBranding } from "@/app/actions/org-admin";
import { ColorPickerInput } from "@/components/org/color-picker-input";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default async function OrgBrandingPage({ params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);
  const org = adminCtx.org!;

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto font-sans">
      <div className="mb-6">
        <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
          <Palette className="h-8 w-8 text-brand" /> Branding Settings
        </h1>
        <p className="text-zinc-400 font-sans mt-1 text-sm">
          Customize <span className="font-bold text-white">{org.name}</span>'s logo, colors, and portal appearance.
        </p>
      </div>

      <Card className="glass-card border-zinc-800">
        <CardHeader>
          <CardTitle className="text-white uppercase tracking-wider text-lg">Custom Branding & Theme</CardTitle>
          <CardDescription className="text-zinc-400 text-xs">
            These settings will update your public site, registration forms, and OBS stream overlays.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={updateOrgBranding} className="space-y-6">
            <input type="hidden" name="org_slug" value={orgSlug} />

            {/* Current Logo Preview */}
            <div className="space-y-2">
              <Label className="text-zinc-200">Organization Logo</Label>
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center font-bold text-xl text-white overflow-hidden">
                  {org.logo_url ? (
                    <img src={org.logo_url} alt={org.name} className="h-full w-full object-cover" />
                  ) : (
                    org.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div>
                  <Label htmlFor="logo_file" className="cursor-pointer flex items-center gap-2 px-3 py-2 bg-zinc-900 border border-zinc-700 text-xs text-zinc-300 rounded hover:text-white font-mono">
                    <Upload className="h-3.5 w-3.5" /> Upload New Logo (PNG / WEBP)
                    <input id="logo_file" name="logo_file" type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" />
                  </Label>
                  <p className="text-[10px] text-zinc-500 mt-1">Recommended size: 512x512 PNG with transparent background</p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="name" className="text-zinc-200">Organization Name *</Label>
              <Input
                id="name"
                name="name"
                defaultValue={org.name}
                required
                className="bg-zinc-950 border-zinc-800 text-white"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tagline" className="text-zinc-200">Tagline / Motto</Label>
              <Input
                id="tagline"
                name="tagline"
                defaultValue={org.tagline || ""}
                placeholder="e.g. Dominate the Arena"
                className="bg-zinc-950 border-zinc-800 text-white"
              />
            </div>

            {/* Home Page Hero Banner Image URL */}
            <div className="space-y-2 border-t border-zinc-800/80 pt-4">
              <Label htmlFor="banner_url" className="text-zinc-200">Home Page Hero Banner Image (Direct Image URL Link)</Label>
              <Input
                id="banner_url"
                name="banner_url"
                defaultValue={org.banner_url || ""}
                placeholder="https://images.unsplash.com/... or https://i.imgur.com/..."
                className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
              />
              <p className="text-xs text-zinc-500 font-sans">
                Paste a direct image link URL. This image will render as the hero backdrop on your organization's public home page.
              </p>
              {org.banner_url && (
                <div className="mt-2 h-28 w-full rounded-lg overflow-hidden border border-zinc-800 relative bg-zinc-950">
                  <img src={org.banner_url} alt="Banner Preview" className="w-full h-full object-cover opacity-70" />
                  <span className="absolute bottom-2 right-2 text-[10px] font-mono bg-black/80 text-zinc-300 px-2 py-0.5 rounded border border-zinc-800">
                    Live Banner Preview
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ColorPickerInput
                id="primary_color"
                name="primary_color"
                defaultValue={org.primary_color || "#ef4444"}
                label="Primary Brand Color (Hex)"
              />
              <ColorPickerInput
                id="accent_color"
                name="accent_color"
                defaultValue={org.accent_color || "#f97316"}
                label="Accent Color (Hex)"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contact_email" className="text-zinc-200">Public Contact Email</Label>
                <Input
                  id="contact_email"
                  name="contact_email"
                  defaultValue={org.contact_email || ""}
                  placeholder="support@thunderbolt.com"
                  className="bg-zinc-950 border-zinc-800 text-white"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact_phone" className="text-zinc-200">Public Contact Phone</Label>
                <Input
                  id="contact_phone"
                  name="contact_phone"
                  defaultValue={org.contact_phone || ""}
                  placeholder="+91 98765 43210"
                  className="bg-zinc-950 border-zinc-800 text-white"
                />
              </div>
            </div>

            {/* Payment & UPI Settings */}
            <div className="space-y-4 border-t border-zinc-800/80 pt-4">
              <div className="space-y-2">
                <Label htmlFor="payment_upi_id" className="text-zinc-200">Custom Payment UPI ID (For Team Entry Fee QR Code)</Label>
                <Input
                  id="payment_upi_id"
                  name="payment_upi_id"
                  defaultValue={org.payment_upi_id || ""}
                  placeholder="e.g. thunderbolt@upi or 9876543210@paytm"
                  className="bg-zinc-950 border-zinc-800 text-white font-mono"
                />
                <p className="text-xs text-zinc-500 font-sans">
                  Teams registering for your tournaments will see a QR code generated for this UPI ID. Payments go directly to your account, and team submissions land in your <strong>Verify Payments</strong> queue for manual verification.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <Label className="text-zinc-200">Payment QR Code Image (Optional)</Label>
                <div className="flex items-center gap-4">
                  {org.payment_qr_url && (
                    <img src={org.payment_qr_url} alt="Payment QR" className="h-20 w-20 object-contain border border-zinc-800 rounded-lg bg-white p-1" />
                  )}
                  <div>
                    <Label htmlFor="payment_qr_file" className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 bg-zinc-900 border border-zinc-700 text-xs text-zinc-300 rounded hover:text-white font-mono">
                      <Upload className="h-3.5 w-3.5" /> Upload QR Image (PNG / WEBP)
                      <input id="payment_qr_file" name="payment_qr_file" type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" />
                    </Label>
                    <p className="text-[10px] text-zinc-500 mt-1">Upload a custom payment QR code image instead of auto-generated UPI QR</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="website_url" className="text-zinc-200">External Website URL (Optional)</Label>
              <Input
                id="website_url"
                name="website_url"
                defaultValue={org.website_url || ""}
                placeholder="https://thunderboltesports.com"
                className="bg-zinc-950 border-zinc-800 text-white font-mono"
              />
            </div>

            {/* Social Media Links */}
            <div className="space-y-4 border-t border-zinc-800/80 pt-4">
              <Label className="text-zinc-200 text-sm font-bold uppercase tracking-wider block">Social Media Links</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="social_youtube" className="text-zinc-400 text-xs">YouTube Channel URL</Label>
                  <Input
                    id="social_youtube"
                    name="social_youtube"
                    defaultValue={(org.social_links as any)?.youtube || ""}
                    placeholder="https://youtube.com/@yourchannel"
                    className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="social_instagram" className="text-zinc-400 text-xs">Instagram URL</Label>
                  <Input
                    id="social_instagram"
                    name="social_instagram"
                    defaultValue={(org.social_links as any)?.instagram || ""}
                    placeholder="https://instagram.com/yourpage"
                    className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="social_discord" className="text-zinc-400 text-xs">Discord Invite URL</Label>
                  <Input
                    id="social_discord"
                    name="social_discord"
                    defaultValue={(org.social_links as any)?.discord || ""}
                    placeholder="https://discord.gg/yourserver"
                    className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="social_twitter" className="text-zinc-400 text-xs">Twitter / X URL</Label>
                  <Input
                    id="social_twitter"
                    name="social_twitter"
                    defaultValue={(org.social_links as any)?.twitter || ""}
                    placeholder="https://x.com/yourhandle"
                    className="bg-zinc-950 border-zinc-800 text-white font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 flex items-center justify-end border-t border-zinc-800">
              <Button 
                type="submit" 
                className="bg-brand text-white hover:bg-brand/90 font-bold uppercase tracking-wider text-xs"
              >
                Save Branding Settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
