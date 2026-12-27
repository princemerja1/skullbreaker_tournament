import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { branding } from "@/config/branding";

interface AppLogoProps {
  className?: string;
  imageClassName?: string;
  showWordmark?: boolean;
  showDualLogo?: boolean;
  href?: string | null;
  priority?: boolean;
  logoUrl?: string;
  eventLogoUrl?: string;
  altText?: string;
}

export function AppLogo({
  className,
  imageClassName,
  showWordmark = true,
  showDualLogo = true,
  href = "/",
  priority = false,
  logoUrl,
  eventLogoUrl = branding.assets.eventLogoUrl,
  altText = branding.appName,
}: AppLogoProps) {
  const isCustomSingleLogo = Boolean(logoUrl && logoUrl !== branding.assets.logoUrl);
  const primarySrc = logoUrl || (showWordmark ? branding.assets.logoUrl : branding.assets.logoSquareUrl);
  const shouldRenderDual = showDualLogo && showWordmark && !isCustomSingleLogo && Boolean(eventLogoUrl);

  const content = shouldRenderDual ? (
    <div className="flex items-center gap-2.5 sm:gap-3.5">
      <Image
        src={primarySrc}
        alt={branding.universityName}
        width={156}
        height={48}
        unoptimized={primarySrc.endsWith(".svg")}
        className={cn("h-9 w-auto sm:h-11 object-contain", imageClassName)}
        priority={priority}
      />
      <span className="h-6 sm:h-7 w-px bg-zinc-700/80 shrink-0" aria-hidden="true" />
      <Image
        src={eventLogoUrl}
        alt={branding.eventName}
        width={220}
        height={64}
        unoptimized={eventLogoUrl.endsWith(".svg")}
        className={cn("h-12 w-auto sm:h-14 object-contain", imageClassName)}
        priority={priority}
      />
    </div>
  ) : (
    <>
      <Image
        src={primarySrc}
        alt={altText}
        width={showWordmark ? 160 : 48}
        height={showWordmark ? 64 : 48}
        unoptimized={primarySrc.endsWith(".svg")}
        className={cn("h-auto w-auto object-contain", imageClassName)}
        priority={priority}
      />
      {!showWordmark && <span className="sr-only">{branding.shortName}</span>}
    </>
  );

  if (href === null) {
    return <div className={cn("flex items-center", className)}>{content}</div>;
  }

  return (
    <Link href={href} className={cn("flex items-center transition opacity-95 hover:opacity-100", className)}>
      {content}
    </Link>
  );
}

interface OverlayBrandLogoProps {
  orgLogoUrl?: string | null;
  orgName?: string | null;
  imgClassName?: string;
  wrapperClassName?: string;
}

/**
 * Broadcast-safe logo lockup for OBS 1920x1080 overlays.
 * Uses native <img> tags so OBS Browser Sources render immediately without Next/Image hydration delays.
 * Shows custom tenant org logo if configured, otherwise renders CHARUSAT × SPOURAL dual-logo lockup.
 */
export function OverlayBrandLogo({
  orgLogoUrl,
  orgName,
  imgClassName = "h-14 max-w-[240px] object-contain filter drop-shadow-[0_0_20px_rgba(0,0,0,0.85)]",
  wrapperClassName = "flex items-center justify-center gap-5",
}: OverlayBrandLogoProps) {
  if (orgLogoUrl) {
    return (
      <img
        src={orgLogoUrl}
        alt={orgName || branding.appName}
        className={imgClassName}
      />
    );
  }

  return (
    <div className={wrapperClassName}>
      <img
        src={branding.assets.logoUrl}
        alt={branding.universityName}
        className={imgClassName}
      />
      <span className="h-9 w-0.5 bg-white/25 rounded-full shrink-0" aria-hidden="true" />
      <img
        src={branding.assets.eventLogoUrl}
        alt={branding.eventName}
        className={cn("h-20 max-w-[320px] object-contain filter drop-shadow-[0_0_20px_rgba(0,0,0,0.85)]", imgClassName)}
      />
    </div>
  );
}

export const CharusatSpouralLogo = AppLogo;
// Backward-compatible alias for existing imports
export const SkullbreakerLogo = AppLogo;
