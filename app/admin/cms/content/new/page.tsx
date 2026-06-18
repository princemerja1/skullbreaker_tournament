import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ContentForm } from "../content-form";

export default function NewContentPage() {
  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto">
      <div className="mb-8">
        <Link href="/admin/cms" className="inline-flex items-center text-sm text-zinc-500 hover:text-brand transition-colors mb-4 font-bold uppercase tracking-widest">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to CMS
        </Link>
        <h1 className="text-3xl font-bold uppercase text-white tracking-widest">New Article or Video</h1>
        <p className="text-zinc-400 font-sans mt-2">Publish a new post to the News or Media pages.</p>
      </div>

      <ContentForm />
    </div>
  );
}
