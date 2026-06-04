"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Script from "next/script";
import { Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  registrationFormSchema,
  type RegistrationFormInput,
} from "@/lib/validators";
import { formatCurrency } from "@/lib/utils";

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => { open: () => void };
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  prefill?: { name?: string; contact?: string };
  theme?: { color?: string };
  modal?: { ondismiss?: () => void };
}

interface RegistrationFormProps {
  entryFee: number;
  tournamentName: string;
  slotsAvailable: boolean;
}

export function RegistrationForm({
  entryFee,
  tournamentName,
  slotsAvailable,
}: RegistrationFormProps) {
  const router = useRouter();
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const errorParam = new URLSearchParams(window.location.search).get("error");
    if (errorParam) {
      setSubmitError(errorParam);
    }
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegistrationFormInput>({
    resolver: zodResolver(registrationFormSchema),
    defaultValues: {
      players: [
        { player_name: "", bgmi_id: "" },
        { player_name: "", bgmi_id: "" },
        { player_name: "", bgmi_id: "" },
        { player_name: "", bgmi_id: "" },
      ],
      substitute_name: "",
      substitute_bgmi_id: "",
      gateway: "razorpay",
    },
  });

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "image/png") {
      setSubmitError("Logo must be PNG format");
      return;
    }
    if (file.size > 1024 * 1024) {
      setSubmitError("Logo must be under 1 MB");
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setSubmitError(null);
  }

  async function onSubmit(data: RegistrationFormInput) {
    if (!slotsAvailable) {
      setSubmitError("All team slots are filled. Registration is closed.");
      return;
    }
    if (!logoFile) {
      setSubmitError("Please upload your team logo (PNG, max 1 MB)");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      formData.append("logo", logoFile);
      formData.append("data", JSON.stringify(data));

      const orderRes = await fetch("/api/create-order", {
        method: "POST",
        body: formData,
      });
      const orderJson = await orderRes.json();

      if (!orderRes.ok) {
        setSubmitError(orderJson.error ?? "Failed to create payment order");
        setIsSubmitting(false);
        return;
      }

      if (orderJson.gateway === "phonepe") {
        if (orderJson.url) {
          window.location.href = orderJson.url;
        } else {
          setSubmitError("Failed to retrieve PhonePe checkout URL");
          setIsSubmitting(false);
        }
        return;
      }

      const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      if (!key || !window.Razorpay) {
        setSubmitError("Payment gateway not configured");
        setIsSubmitting(false);
        return;
      }

      const options: RazorpayOptions = {
        key,
        amount: orderJson.amount,
        currency: orderJson.currency,
        name: tournamentName,
        description: `Team registration — ${data.team_name}`,
        order_id: orderJson.orderId,
        prefill: {
          name: data.captain_name,
          contact: data.whatsapp.replace(/\D/g, "").slice(-10),
        },
        theme: { color: "#dc2626" },
        handler: async (response) => {
          const verifyRes = await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          const verifyJson = await verifyRes.json();
          if (!verifyRes.ok) {
            setSubmitError(verifyJson.error ?? "Payment verification failed");
            setIsSubmitting(false);
            return;
          }
          const params = new URLSearchParams({
            registration_id: verifyJson.registrationId,
            team_name: verifyJson.teamName,
            payment_id: response.razorpay_payment_id,
          });
          router.push(`/success?${params.toString()}`);
        },
        modal: {
          ondismiss: () => setIsSubmitting(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch {
      setSubmitError("Something went wrong. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Team Information</CardTitle>
            <CardDescription>Entry fee: {formatCurrency(entryFee)} per team</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="team_name">Team Name *</Label>
              <Input id="team_name" {...register("team_name")} placeholder="Your squad name" />
              {errors.team_name && (
                <p className="mt-1 text-sm text-red-400">{errors.team_name.message}</p>
              )}
            </div>
            <div>
              <Label htmlFor="logo">Team Logo (PNG, 512×512 recommended, max 1 MB) *</Label>
              <div className="mt-2 flex items-center gap-4">
                {logoPreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoPreview} alt="Logo preview" className="h-16 w-16 rounded-lg object-cover border border-zinc-700" />
                )}
                <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-zinc-600 px-4 py-3 text-sm text-zinc-400 hover:border-brand/50">
                  <Upload className="h-4 w-4" />
                  Choose PNG
                  <input id="logo" type="file" accept="image/png" className="hidden" onChange={handleLogoChange} />
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Captain</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="captain_name">Captain Name *</Label>
              <Input id="captain_name" {...register("captain_name")} />
              {errors.captain_name && <p className="mt-1 text-sm text-red-400">{errors.captain_name.message}</p>}
            </div>
            <div>
              <Label htmlFor="captain_bgmi_id">Captain BGMI ID *</Label>
              <Input id="captain_bgmi_id" {...register("captain_bgmi_id")} />
              {errors.captain_bgmi_id && <p className="mt-1 text-sm text-red-400">{errors.captain_bgmi_id.message}</p>}
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="whatsapp">WhatsApp Number *</Label>
              <Input id="whatsapp" {...register("whatsapp")} placeholder="9876543210 or +919876543210" />
              {errors.whatsapp && <p className="mt-1 text-sm text-red-400">{errors.whatsapp.message}</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Squad Members</CardTitle>
            <CardDescription>Player 1 is the captain (same BGMI ID as above)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="grid gap-4 rounded-lg border border-zinc-800 p-4 sm:grid-cols-2">
                <p className="sm:col-span-2 text-sm font-medium text-brand/90">
                  Player {i + 1}{i === 0 ? " (Captain)" : ""}
                </p>
                <div>
                  <Label>Name *</Label>
                  <Input {...register(`players.${i}.player_name`)} />
                  {errors.players?.[i]?.player_name && (
                    <p className="mt-1 text-sm text-red-400">{errors.players[i]?.player_name?.message}</p>
                  )}
                </div>
                <div>
                  <Label>BGMI ID *</Label>
                  <Input {...register(`players.${i}.bgmi_id`)} />
                  {errors.players?.[i]?.bgmi_id && (
                    <p className="mt-1 text-sm text-red-400">{errors.players[i]?.bgmi_id?.message}</p>
                  )}
                </div>
              </div>
            ))}
            <div className="grid gap-4 rounded-lg border border-dashed border-zinc-700 p-4 sm:grid-cols-2">
              <p className="sm:col-span-2 text-sm font-medium text-zinc-400">Substitute (optional)</p>
              <div>
                <Label>Substitute Name</Label>
                <Input {...register("substitute_name")} />
              </div>
              <div>
                <Label>Substitute BGMI ID</Label>
                <Input {...register("substitute_bgmi_id")} />
                {errors.substitute_bgmi_id && (
                  <p className="mt-1 text-sm text-red-400">{errors.substitute_bgmi_id.message}</p>
                )}
              </div>
            </div>
            {errors.players?.message && (
              <p className="text-sm text-red-400">{String(errors.players.message)}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payment Method</CardTitle>
            <CardDescription>Choose how you want to pay</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3 sm:flex-row">
              <label className="flex-1 flex items-center gap-3 rounded-lg border border-zinc-800 p-4 hover:border-brand/50 cursor-pointer transition [&:has(:checked)]:border-brand [&:has(:checked)]:bg-brand/5">
                <input
                  type="radio"
                  value="razorpay"
                  {...register("gateway")}
                  className="h-4 w-4 accent-brand"
                />
                <div className="text-left">
                  <p className="font-semibold text-white text-sm">Razorpay</p>
                  <p className="text-xs text-zinc-500">UPI, Cards, NetBanking</p>
                </div>
              </label>
              <label className="flex-1 flex items-center gap-3 rounded-lg border border-zinc-800 p-4 hover:border-brand/50 cursor-pointer transition [&:has(:checked)]:border-brand [&:has(:checked)]:bg-brand/5">
                <input
                  type="radio"
                  value="phonepe"
                  {...register("gateway")}
                  className="h-4 w-4 accent-brand"
                />
                <div className="text-left">
                  <p className="font-semibold text-white text-sm">PhonePe</p>
                  <p className="text-xs text-zinc-500">PhonePe App, UPI</p>
                </div>
              </label>
            </div>
            {errors.gateway && (
              <p className="mt-2 text-sm text-red-400">{errors.gateway.message}</p>
            )}
          </CardContent>
        </Card>

        {submitError && (
          <div className="rounded-lg border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {submitError}
          </div>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || !slotsAvailable}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing…
            </>
          ) : (
            `Pay ${formatCurrency(entryFee)} & Register`
          )}
        </Button>
      </form>
    </>
  );
}
