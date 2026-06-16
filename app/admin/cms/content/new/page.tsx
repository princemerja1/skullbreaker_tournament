import { createContent } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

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

      <form action={createContent} className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Content Type</label>
              <select name="type" required className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
                <option value="news">News Article</option>
                <option value="video">Video / VOD</option>
                <option value="blog">Blog Post</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Author</label>
              <Input name="author" placeholder="e.g. Admin Team" required />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Title</label>
            <Input name="title" placeholder="Enter an engaging title..." required />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">URL Slug</label>
            <Input name="slug" placeholder="e.g. grand-finals-recap" required />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Thumbnail URL</label>
            <Input name="thumbnail_url" placeholder="https://example.com/image.jpg" />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Content Body (Plain Text / HTML)</label>
            <Textarea name="content" placeholder="Write your article content or paste a YouTube embed link here..." rows={8} />
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-900 flex justify-end">
          <Button type="submit" className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider">
            <Save className="h-4 w-4 mr-2" /> Publish Content
          </Button>
        </div>
      </form>
    </div>
  );
}
