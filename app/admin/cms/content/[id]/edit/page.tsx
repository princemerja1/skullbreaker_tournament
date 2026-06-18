import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { ContentForm } from "../../content-form";

export const dynamic = "force-dynamic";

export default async function EditContentPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const id = resolvedParams.id;
  
  const supabase = createServiceClient();
  const { data: content } = await supabase
    .from("content")
    .select("*")
    .eq("id", id)
    .single();

  if (!content) return notFound();

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto">
      <div className="mb-8">
        <Link href="/admin/cms" className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to CMS
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">Edit Content</h1>
        <p className="text-zinc-400 font-sans mt-2">Modify the details of your article or video.</p>
      </div>

      <ContentForm initialData={content} />
    </div>
  );
}
