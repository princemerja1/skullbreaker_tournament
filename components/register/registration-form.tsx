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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  image?: string;
}

interface RegistrationFormProps {
  entryFee: number;
  tournamentName: string;
  slotsAvailable: boolean;
  userId: string;
}

async function convertImageToPngWithWhiteBackground(file: File): Promise<File> {
  const imageBitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = imageBitmap.width;
  canvas.height = imageBitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create canvas context");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(imageBitmap, 0, 0);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("Failed to convert logo image");

  return new File([blob], file.name, { type: "image/png" });
}

export function RegistrationForm({
  entryFee,
  tournamentName,
  slotsAvailable,
  userId,
}: RegistrationFormProps) {
  const router = useRouter();
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRazorpayReady, setIsRazorpayReady] = useState(false);
  
  useEffect(() => {
    if (typeof window !== "undefined" && window.Razorpay) {
      setIsRazorpayReady(true);
    }
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<RegistrationFormInput>({
    resolver: zodResolver(registrationFormSchema),
    defaultValues: {
      accepted_rules: false as unknown as true,
      players: [
        { player_name: "" },
        { player_name: "" },
        { player_name: "" },
        { player_name: "" },
      ],
      substitute_name: "",
    },
  });

  const acceptedRules = watch("accepted_rules");

  async function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type)) {
      setSubmitError("Logo must be PNG, JPG or WEBP format");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError("Logo must be under 5 MB");
      return;
    }

    try {
      const converted = await convertImageToPngWithWhiteBackground(file);
      if (converted.size > 5 * 1024 * 1024) {
        setSubmitError("Logo must be under 5 MB after conversion");
        return;
      }
      setLogoFile(converted);
      setLogoPreview(URL.createObjectURL(converted));
      setSubmitError(null);
    } catch (error) {
      console.error("Logo conversion failed", error);
      setSubmitError("Unable to prepare logo. Please try a different image.");
    }
  }

  async function onSubmit(data: RegistrationFormInput) {
    if (!slotsAvailable) {
      setSubmitError("All team slots are filled. Registration is closed.");
      return;
    }
    if (!isRazorpayReady && typeof window.Razorpay === "undefined") {
      setSubmitError("Payment gateway is still loading. Please wait a moment.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      if (logoFile) formData.append("logo", logoFile);
      formData.append("data", JSON.stringify(data));
      formData.append("user_id", userId);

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
        image: `${window.location.origin}/SkullBreaker.webp`,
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
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setIsRazorpayReady(true)}
      />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Team Information</CardTitle>
            <CardDescription>
              Entry fee: {formatCurrency(entryFee)} per team
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="team_name">Team Name *</Label>
              <Input
                id="team_name"
                {...register("team_name")}
                placeholder="Your squad name"
              />
              {errors.team_name && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.team_name.message}
                </p>
              )}
            </div>
            <div>
              <Label htmlFor="logo">
                Team Logo (optional — PNG, JPG, or WEBP; 512×512 recommended,
                max 5 MB)
              </Label>
              <p className="text-xs text-zinc-500 mt-1">
                Transparent images will be converted to a white background. If
                you don't upload a logo, initials from your team name will be
                used.
              </p>
              <div className="mt-2 flex items-center gap-4">
                {logoPreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoPreview}
                    alt="Logo preview"
                    className="h-16 w-16 rounded-lg object-cover border border-zinc-700"
                  />
                )}
                <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-zinc-600 px-4 py-3 text-sm text-zinc-400 hover:border-brand/50">
                  <Upload className="h-4 w-4" />
                  Choose image
                  <input
                    id="logo"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={handleLogoChange}
                  />
                </label>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>IGL</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="captain_name">IGL Full Name *</Label>
              <Input id="captain_name" {...register("captain_name")} />
              {errors.captain_name && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.captain_name.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="whatsapp">WhatsApp Number *</Label>
              <Input
                id="whatsapp"
                {...register("whatsapp")}
                placeholder="9876543210 or +919876543210"
              />
              {errors.whatsapp && (
                <p className="mt-1 text-sm text-red-400">
                  {errors.whatsapp.message}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Squad Members</CardTitle>
            <CardDescription>Player 1 is the IGL</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="grid gap-4 rounded-lg border border-zinc-800 p-4 sm:grid-cols-2"
              >
                <p className="sm:col-span-2 text-sm font-medium text-brand/90">
                  Player {i + 1}
                  {i === 0 ? " (IGL)" : ""}
                </p>
                <div>
                  <Label>In-game Name *</Label>
                  <Input {...register(`players.${i}.player_name`)} />
                  {errors.players?.[i]?.player_name && (
                    <p className="mt-1 text-sm text-red-400">
                      {errors.players[i]?.player_name?.message}
                    </p>
                  )}
                </div>
              </div>
            ))}
            <div className="grid gap-4 rounded-lg border border-dashed border-zinc-700 p-4 sm:grid-cols-2">
              <p className="sm:col-span-2 text-sm font-medium text-zinc-400">
                Substitute (optional)
              </p>
              <div>
                <Label>Substitute In-game Name</Label>
                <Input {...register("substitute_name")} />
              </div>
            </div>
            {errors.players?.message && (
              <p className="text-sm text-red-400">
                {String(errors.players.message)}
              </p>
            )}
          </CardContent>
        </Card>

        {submitError && (
          <div className="rounded-lg border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {submitError}
          </div>
        )}

        <div className="flex items-start gap-3 mt-4 bg-zinc-950/50 p-4 rounded-xl border border-zinc-900/80">
          <input
            id="accept_rules"
            type="checkbox"
            checked={acceptedRules ?? false}
            onChange={(e) =>
              setValue("accepted_rules", e.target.checked as unknown as true)
            }
            className="h-5 w-5 mt-0.5 accent-brand rounded border-zinc-700 bg-zinc-900"
          />
          <div className="flex flex-col gap-1">
            <label
              htmlFor="accept_rules"
              className="text-sm text-zinc-300"
            >
              I agree to the{" "}
              <a href="/rules" target="_blank" className="text-brand hover:underline">Rulebook</a>,{" "}
              <a href="/terms" target="_blank" className="text-brand hover:underline">Terms & Conditions</a>,{" "}
              <a href="/privacy" target="_blank" className="text-brand hover:underline">Privacy Policy</a>, and{" "}
              <a href="/refund" target="_blank" className="text-brand hover:underline">Refund Policy</a>.
            </label>
            {errors.accepted_rules && (
              <p className="text-sm text-red-400">
                {errors.accepted_rules.message}
              </p>
            )}
            <p className="text-xs text-zinc-500">
              Check this box to enable the payment button.
            </p>
          </div>
        </div>

        <div className="space-y-3 bg-red-950/10 p-4 rounded-xl border border-red-900/30 text-xs text-zinc-400 font-mono leading-relaxed">
          <p>
            <strong className="text-zinc-200 font-sans">Fee Notice:</strong> Registration fee is for tournament participation/operations and does not guarantee any prize.
          </p>
          <p>
            <strong className="text-zinc-200 font-sans">Payout Notice:</strong> Prize money is awarded only to eligible winners after result verification.
          </p>
          <p className="text-red-400/90">
            <strong className="text-red-400 font-sans">Fraud Notice:</strong> False payment claims, fake screenshots, and identity/roster mismatch may lead to immediate rejection or ban without refund.
          </p>
        </div>

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isSubmitting}
        >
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
