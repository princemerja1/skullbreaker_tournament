import { ObsController } from "./obs-controller";

export const dynamic = "force-dynamic";

export default async function OverlayPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  
  return (
    <div className="w-full h-full relative">
      <ObsController slug={resolvedParams.slug} />
    </div>
  );
}
