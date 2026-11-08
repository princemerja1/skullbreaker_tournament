import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { branding } from "@/config/branding";

interface AppLogoProps {
  className?: string;
  imageClassName?: string;
  showWordmark?: boolean;
  href?: string | null;
  priority?: boolean;
  logoUrl?: string;
  altText?: string;
}

export function AppLogo({
  className,
  imageClassName,
  showWordmark = true,
  href = "/",
  priority = false,
  logoUrl = branding.assets.logoUrl,
  altText = branding.appName,
}: AppLogoProps) {
  const content = (
    <>
      <Image
        src={logoUrl}
        alt={altText}
        width={showWordmark ? 160 : 48}
        height={showWordmark ? 64 : 48}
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
    <Link href={href} className={cn("flex items-center transition opacity-90 hover:opacity-100", className)}>
      {content}
    </Link>
  );
}

// Backward-compatible alias for existing imports
export const SkullbreakerLogo = AppLogo;

