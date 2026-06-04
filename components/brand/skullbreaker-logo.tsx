import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface SkullbreakerLogoProps {
  className?: string;
  imageClassName?: string;
  showWordmark?: boolean;
  href?: string | null;
  priority?: boolean;
}

export function SkullbreakerLogo({
  className,
  imageClassName,
  showWordmark = true,
  href = "/",
  priority = false,
}: SkullbreakerLogoProps) {
  const content = (
    <>
      <Image
        src="/SkullBreaker.webp"
        alt="Skullbreaker Esports"
        width={showWordmark ? 160 : 48}
        height={showWordmark ? 64 : 48}
        className={cn("h-auto w-auto object-contain", imageClassName)}
        priority={priority}
      />
      {!showWordmark && <span className="sr-only">Skullbreaker</span>}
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
