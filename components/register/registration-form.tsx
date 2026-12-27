"use client";

import { useState, useEffect, useRef } from "react";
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
import { compressImageClient } from "@/lib/client-image-compression";
import { AdminUserSearch, type AdminUserSearchTeam } from "@/components/admin/admin-user-search";



interface PreviousRegistration {
  team_name: string;
  captain_name: string;
  whatsapp: string;
  logo_url: string | null;
  players: { player_name: string }[];
  substitute_name: string;
  has_free_slot?: boolean;
  free_slot_value?: number;
  free_slot_source_tournament_id?: string;
  free_slot_source_tournament_name?: string;
}

interface RegistrationFormProps {
  tournamentId: string;
  entryFee: number;
  tournamentName: string;
  slotsAvailable: boolean;
  userId: string;
  userEmail?: string | null;
  previousRegistration?: PreviousRegistration | null;
  isAdmin?: boolean;
  customUpiId?: string | null;
  customOrgName?: string | null;
  customOrgSlug?: string | null;
}

async function convertImageToPngWithWhiteBackground(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Unable to create canvas context"));
          return;
        }

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);

        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error("Failed to convert logo image"));
            return;
          }
          resolve(new File([blob], file.name, { type: "image/png" }));
        }, "image/png");
      };
      img.onerror = () => reject(new Error("Failed to load logo image element"));
      img.src = event.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read logo file"));
    reader.readAsDataURL(file);
  });
}

export function RegistrationForm({
  tournamentId,
  entryFee,
  tournamentName,
  slotsAvailable,
  userId,
  userEmail,
  previousRegistration,
  isAdmin,
  customUpiId,
  customOrgName,
  customOrgSlug,
}: RegistrationFormProps) {
  const router = useRouter();
  const hasClaimableFreeSlot = !!previousRegistration?.has_free_slot;
  const freeSlotValue = previousRegistration?.free_slot_value || 0;
  const effectiveEntryFee = hasClaimableFreeSlot ? Math.max(0, entryFee - freeSlotValue) : entryFee;

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(previousRegistration?.logo_url || null);
  const [existingLogoUrl, setExistingLogoUrl] = useState<string | null>(previousRegistration?.logo_url || null);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<string>("default");
  const [targetUserId, setTargetUserId] = useState("");

  const handleAdminSelectTeam = (team: AdminUserSearchTeam) => {
    setValue("team_name", team.teamName, { shouldValidate: true, shouldDirty: true });
    setValue("captain_name", team.captainName, { shouldValidate: true, shouldDirty: true });
    setValue("whatsapp", team.whatsapp, { shouldValidate: true, shouldDirty: true });

    if (team.players && team.players.length > 0) {
      const playersArray = [
        ...team.players.slice(0, 4),
        ...Array.from({ length: Math.max(0, 4 - team.players.length) }, () => ({ player_name: "" })),
      ];
      setValue("players", playersArray, { shouldValidate: true, shouldDirty: true });
    }

    if (team.substituteName) {
      setValue("substitute_name", team.substituteName, { shouldValidate: true, shouldDirty: true });
    }

    if (team.logoUrl) {
      setExistingLogoUrl(team.logoUrl);
      setLogoPreview(team.logoUrl);
      setLogoFile(null);
    }
  };

  const handleAdminClearSelection = () => {
    setTargetUserId("");
  };

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermissionStatus(Notification.permission);
    }
  }, []);

  const requestNotificationPermission = async () => {
    if (!("Notification" in window) || typeof Notification.requestPermission !== "function") {
      console.warn("This browser does not support system notifications.");
      return;
    }
    try {
      const req = Notification.requestPermission();
      if (req && typeof req.then === "function") {
        const permission = await req;
        setPermissionStatus(permission);
      } else {
        Notification.requestPermission((permission) => {
          setPermissionStatus(permission);
        });
      }
    } catch (err) {
      console.error("Failed to request notification permission:", err);
    }
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<RegistrationFormInput>({
    resolver: zodResolver(registrationFormSchema),
    defaultValues: {
      accepted_rules: false as unknown as true,
      team_name: previousRegistration?.team_name || "",
      captain_name: previousRegistration?.captain_name || "",
      whatsapp: previousRegistration?.whatsapp || "",
      players: previousRegistration?.players?.length
        ? [
            ...previousRegistration.players.slice(0, 4),
            ...Array.from({ length: Math.max(0, 4 - previousRegistration.players.length) }, () => ({ player_name: "" })),
          ]
        : [
            { player_name: "" },
            { player_name: "" },
            { player_name: "" },
            { player_name: "" },
          ],
      substitute_name: previousRegistration?.substitute_name || "",
    },
  });

  const hasAutoFilledRef = useRef(false);

  useEffect(() => {
    if (previousRegistration && !hasAutoFilledRef.current) {
      hasAutoFilledRef.current = true;
      if (previousRegistration.logo_url && !logoPreview) {
        setLogoPreview(previousRegistration.logo_url);
        setExistingLogoUrl(previousRegistration.logo_url);
      }
      reset({
        accepted_rules: false as unknown as true,
        team_name: previousRegistration.team_name || "",
        captain_name: previousRegistration.captain_name || "",
        whatsapp: previousRegistration.whatsapp || "",
        players: previousRegistration.players?.length
          ? [
              ...previousRegistration.players.slice(0, 4),
              ...Array.from({ length: Math.max(0, 4 - previousRegistration.players.length) }, () => ({ player_name: "" })),
            ]
          : [
              { player_name: "" },
              { player_name: "" },
              { player_name: "" },
              { player_name: "" },
            ],
        substitute_name: previousRegistration.substitute_name || "",
      });
    }
  }, [previousRegistration, reset, logoPreview]);

  const acceptedRules = watch("accepted_rules");

  const onValidationError = (formErrors: any) => {
    const findFirstErrorKey = (obj: any, prefix = ""): string | null => {
      for (const key in obj) {
        if (obj[key]) {
          const currentPath = prefix ? `${prefix}.${key}` : key;
          if (obj[key].message) {
            return currentPath;
          }
          if (typeof obj[key] === "object") {
            const nested = findFirstErrorKey(obj[key], currentPath);
            if (nested) return nested;
          }
        }
      }
      return null;
    };

    const firstErrorField = findFirstErrorKey(formErrors);
    if (firstErrorField) {
      let element: HTMLElement | null = null;
      if (firstErrorField === "accepted_rules") {
        element = document.getElementById("accept_rules");
      } else {
        element = (document.getElementsByName(firstErrorField)[0] || document.getElementById(firstErrorField)) as HTMLElement | null;
        if (!element) {
          const selector = `[name="${firstErrorField}"]`;
          try {
            element = document.querySelector(selector) as HTMLElement;
          } catch {}
        }
      }

      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
        element.focus({ preventScroll: true });
      }
    }
  };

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
      setExistingLogoUrl(null); // user chose a new logo, discard existing
      setSubmitError(null);
    } catch (error) {
      console.error("Logo conversion failed", error);
      setSubmitError("Unable to prepare logo. Please try a different image.");
    }
  }

  async function handleScreenshotChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type)) {
      setSubmitError("Screenshot must be PNG, JPG or WEBP format");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setSubmitError("Screenshot must be under 10 MB");
      return;
    }
    try {
      const compressed = await compressImageClient(file, 1024, 0.75);
      setScreenshotFile(compressed);
      setScreenshotPreview(URL.createObjectURL(compressed));
      setSubmitError(null);
    } catch {
      setScreenshotFile(file);
      setScreenshotPreview(URL.createObjectURL(file));
      setSubmitError(null);
    }
  }

  async function onSubmit(data: RegistrationFormInput) {
    if (!slotsAvailable) {
      setSubmitError("All team slots are filled. Registration is closed.");
      return;
    }
    if (effectiveEntryFee > 0 && !screenshotFile) {
      setSubmitError("Transaction screenshot is required");
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);

    let submissionUserId = userId;
    if (isAdmin && targetUserId.trim()) {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const target = targetUserId.trim();
      if (!uuidRegex.test(target) && !emailRegex.test(target)) {
        setSubmitError("Target must be a valid UUID or Email address.");
        setIsSubmitting(false);
        return;
      }
      submissionUserId = target;
    }

    // Request notification permission if not yet decided
    if (typeof window !== "undefined" && "Notification" in window && typeof Notification.requestPermission === "function") {
      if (Notification.permission === "default") {
        alert("Please enable notification permission on the next browser prompt. We will notify you instantly with your team confirmation (including your room slot number) and your real-time lobby room ID & password once the match is ready.");
        try {
          const req = Notification.requestPermission();
          if (req && typeof req.then === "function") {
            const permission = await req;
            setPermissionStatus(permission);
          } else {
            // Older callback-based signature
            Notification.requestPermission((permission) => {
              setPermissionStatus(permission);
            });
          }
        } catch (err) {
          console.error("Failed to request notification permission in onSubmit:", err);
        }
      } else if (Notification.permission === "denied") {
        alert("System notifications are blocked. Please enable notification permissions in your browser settings to receive your team confirmation, room slot number, and lobby room ID & password details.");
      }
    }

    try {
      const formData = new FormData();
      if (logoFile) {
        const compressedLogo = await compressImageClient(logoFile, 800, 0.8);
        formData.append("logo", compressedLogo);
      } else if (existingLogoUrl) {
        formData.append("existing_logo_url", existingLogoUrl);
      }

      if (screenshotFile) {
        const compressedScreenshot = await compressImageClient(screenshotFile, 1024, 0.75);
        formData.append("screenshot", compressedScreenshot);
      }
      formData.append("data", JSON.stringify(data));
      formData.append("user_id", submissionUserId);
      formData.append("tournament_id", tournamentId);

      const registerRes = await fetch("/api/register", {
        method: "POST",
        body: formData,
      });
      const registerJson = await registerRes.json();

      if (!registerRes.ok) {
        setSubmitError(registerJson.error ?? "Failed to complete registration");
        setIsSubmitting(false);
        return;
      }

      const params = new URLSearchParams({
        registration_id: registerJson.registrationId,
        team_name: registerJson.teamName,
        status: registerJson.paymentStatus || "pending",
        tournament_id: tournamentId,
        team_id: registerJson.teamId || "",
      });
      if (customOrgSlug) {
        params.set("org_slug", customOrgSlug);
      }
      const successPath = customOrgSlug ? `/o/${customOrgSlug}/success` : "/success";
      router.push(`${successPath}?${params.toString()}`);
    } catch {
      setSubmitError("Something went wrong. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <>
      {hasClaimableFreeSlot && (
        <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 px-4 py-3 text-sm text-zinc-300 mb-4">
          <p className="font-bold text-yellow-500 text-xs uppercase tracking-widest mb-1">
            🎉 {effectiveEntryFee > 0 ? "Partial Free Slot Discount Applied!" : "Free Slot Claimed!"}
          </p>
          <p className="text-zinc-400 text-xs">
            {effectiveEntryFee > 0
              ? `Congratulations! Your team won a free slot (valued at ${formatCurrency(freeSlotValue)}) from your last completed tournament. Discount applied: Entry Fee ${formatCurrency(entryFee)} - Reward ${formatCurrency(freeSlotValue)} = Payable: ${formatCurrency(effectiveEntryFee)}.`
              : "Congratulations! Your team won a free slot from the last completed tournament. Your entry is completely free and will be automatically verified on submission."}
          </p>
        </div>
      )}
      {previousRegistration && !hasClaimableFreeSlot && (
        <div className="rounded-lg border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-zinc-300 mb-4">
          <p className="font-bold text-brand text-xs uppercase tracking-widest mb-1">Previous details loaded</p>
          <p className="text-zinc-400 text-xs">We&apos;ve pre-filled your form with details from your last tournament registration. You can edit any field before submitting.</p>
        </div>
      )}
      <form onSubmit={handleSubmit(onSubmit, onValidationError)} className="space-y-8">
        {isAdmin && (
          <Card className="border-brand/40 bg-brand/5 shadow-xl animate-fade-in-up">
            <CardHeader className="pb-3">
              <CardTitle className="text-brand font-orbitron tracking-wider text-base md:text-lg">
                Admin Override Mode
              </CardTitle>
              <CardDescription className="text-zinc-300 text-xs">
                Register on behalf of another user by searching their User Account or picking an existing team from past registrations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-1">
              <AdminUserSearch
                currentUserId={userId}
                currentUserEmail={userEmail || undefined}
                orgSlug={customOrgSlug}
                orgName={customOrgName}
                targetUserId={targetUserId}
                onChangeTargetUserId={setTargetUserId}
                onSelectTeam={handleAdminSelectTeam}
                onClearSelection={handleAdminClearSelection}
              />
            </CardContent>
          </Card>
        )}
        <Card>
          <CardHeader>
            <CardTitle>Team Information</CardTitle>
            <CardDescription>
              Entry fee: {effectiveEntryFee > 0 ? formatCurrency(effectiveEntryFee) : "Free (Reward Claimed)"} per team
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
                    className="sr-only"
                    onChange={handleLogoChange}
                  />
                </label>
              </div>

              {!previousRegistration ? (
                <div className="rounded-lg border border-brand/20 bg-brand/5 p-3 text-xs text-zinc-400 mt-3 flex items-start gap-2.5">
                  <span className="text-brand text-sm mt-0.5">💡</span>
                  <div>
                    <p className="font-semibold text-zinc-300">First-Time Registration Note</p>
                    <p className="mt-0.5 leading-relaxed">
                      Team logo upload is a <strong>one-time</strong> process. For any future tournaments, your logo will be automatically pre-filled, so you won&apos;t have to upload it again. You can update or change the logo whenever you want.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-zinc-400 mt-3 flex items-start gap-2.5">
                  <span className="text-emerald-500 text-sm mt-0.5">✅</span>
                  <div>
                    <p className="font-semibold text-emerald-400">Previous Logo Loaded</p>
                    <p className="mt-0.5 leading-relaxed">
                      Your team logo from the previous tournament has been pre-filled automatically. You do <strong>not</strong> need to upload it again, but you can choose to update it anytime you want to change it.
                    </p>
                  </div>
                </div>
              )}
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

        {effectiveEntryFee > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Payment details</CardTitle>
            <CardDescription>
              Scan the UPI QR code below to pay {formatCurrency(effectiveEntryFee)}{customOrgName ? ` to ${customOrgName}` : ""}. Once paid, upload the screenshot of your transaction for verification.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col items-center justify-center p-4 bg-zinc-900/50 rounded-xl border border-zinc-800">
              <div className="w-48 h-48 bg-white p-2 rounded-xl flex items-center justify-center relative overflow-hidden mb-4 shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`upi://pay?pa=${customUpiId || "princemerja@yesfam"}&pn=${encodeURIComponent(customOrgName || "CHARUSAT SPOURAL Esports")}&am=${effectiveEntryFee}&cu=INR`)}`}
                  alt="UPI QR Code" 
                  className="w-full h-full object-contain" 
                />
              </div>
              <p className="text-sm text-zinc-400 text-center">
                Amount to pay: <span className="font-bold text-white">{formatCurrency(effectiveEntryFee)}</span>
              </p>
              <p className="text-xs text-zinc-500 font-mono mt-1 text-center">
                UPI ID: <span className="text-zinc-300 font-bold">{customUpiId || "princemerja@yesfam"}</span>
              </p>
            </div>

            <div>
              <Label htmlFor="screenshot">
                Upload Transaction Screenshot * (PNG, JPG, or WEBP; max 10 MB)
              </Label>
              <div className="mt-2 flex items-center gap-4">
                {screenshotPreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={screenshotPreview}
                    alt="Screenshot preview"
                    className="h-20 w-20 rounded-lg object-cover border border-zinc-700 animate-slide-in-row"
                  />
                )}
                <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-zinc-600 px-4 py-3 text-sm text-zinc-400 hover:border-brand/50">
                  <Upload className="h-4 w-4" />
                  Choose screenshot
                  <input
                    id="screenshot"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={handleScreenshotChange}
                  />
                </label>
              </div>
            </div>
          </CardContent>
        </Card>
        )}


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
              I confirm that all team members are <strong className="text-white">18+ years of age</strong> and agree to the{" "}
              <a href={customOrgSlug ? `/o/${customOrgSlug}/rules` : "/rules"} target="_blank" className="text-brand hover:underline">Rulebook</a>,{" "}
              <a href={customOrgSlug ? `/o/${customOrgSlug}/terms` : "/terms"} target="_blank" className="text-brand hover:underline">Terms & Conditions</a>,{" "}
              <a href={customOrgSlug ? `/o/${customOrgSlug}/privacy` : "/privacy"} target="_blank" className="text-brand hover:underline">Privacy Policy</a>, and{" "}
              <a href={customOrgSlug ? `/o/${customOrgSlug}/refund` : "/refund"} target="_blank" className="text-brand hover:underline">Refund Policy</a>.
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
          ) : effectiveEntryFee > 0 ? (
            `Pay ${formatCurrency(effectiveEntryFee)} & Register`
          ) : hasClaimableFreeSlot ? (
            "Claim Free Slot & Register"
          ) : (
            "Register"
          )}
        </Button>
      </form>
    </>
  );
}
