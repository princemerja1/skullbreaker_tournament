import Image from "next/image";

interface TeamCardProps {
  teamName: string;
  logoUrl: string;
}

export function TeamCard({ teamName, logoUrl }: TeamCardProps) {
  return (
    <div className="group flex flex-col items-center rounded-xl border border-zinc-800 bg-zinc-950/50 p-4 transition hover:border-brand/40 hover:shadow-lg hover:shadow-brand/10">
      <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-brand/40 bg-zinc-900">
        <Image
          src={logoUrl}
          alt={`${teamName} logo`}
          fill
          className="object-cover"
          sizes="80px"
        />
      </div>
      <h3 className="mt-3 text-center font-semibold text-zinc-100 group-hover:text-brand">
        {teamName}
      </h3>
    </div>
  );
}
