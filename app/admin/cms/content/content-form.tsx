"use client";

import { useState } from "react";
import { createContent, updateContent } from "@/app/actions/v2-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Save } from "lucide-react";

export function ContentForm({ initialData }: { initialData?: any }) {
  const [contentType, setContentType] = useState(initialData?.type || "news");
  const isEditing = !!initialData;

  return (
    <form action={isEditing ? updateContent : createContent} className="glass-card p-6 md:p-8 border border-zinc-800 rounded-xl space-y-6">
      {isEditing && <input type="hidden" name="id" value={initialData.id} />}
      
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Content Type</label>
            <select name="type" required value={contentType} onChange={(e) => setContentType(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 text-white focus:outline-none focus:border-brand">
              <option value="news">News Article</option>
              <option value="video">Video / VOD</option>
              <option value="blog">Blog Post</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Author</label>
            <Input name="author" placeholder="e.g. Admin Team" defaultValue={initialData?.author} required />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Title</label>
          <Input name="title" placeholder="Enter an engaging title..." defaultValue={initialData?.title} required />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">URL Slug</label>
          <Input name="slug" placeholder="e.g. grand-finals-recap" defaultValue={initialData?.slug} required />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">Thumbnail (Upload or URL)</label>
          <div className="flex flex-col gap-3">
            <Input type="file" name="thumbnail_file" accept="image/png, image/jpeg, image/webp" className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand file:text-white hover:file:bg-brand-hover bg-zinc-950 text-zinc-400 p-0 h-auto" />
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-600 font-bold uppercase">OR</span>
              <Input name="thumbnail_url" placeholder="https://example.com/image.jpg" defaultValue={initialData?.thumbnail_url} className="flex-1" />
            </div>
            {initialData?.thumbnail_url && (
              <div className="mt-1 text-xs text-zinc-500 flex items-center gap-2">
                <span>Current:</span>
                <a href={initialData.thumbnail_url} target="_blank" rel="noreferrer" className="text-brand hover:underline truncate max-w-[200px]">{initialData.thumbnail_url}</a>
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-widest text-zinc-500 mb-2">
            {contentType === "video" ? "YouTube Video ID or Link" : "Content Body (Plain Text / HTML)"}
          </label>
          {contentType === "video" ? (
            <Input name="content" placeholder="e.g. dQw4w9WgXcQ or https://youtube.com/watch?v=..." defaultValue={initialData?.content} required />
          ) : (
            <Textarea name="content" placeholder="Write your article content here..." rows={12} defaultValue={initialData?.content} required />
          )}
        </div>
      </div>

      <div className="pt-6 border-t border-zinc-900 flex justify-end">
        <Button type="submit" className="bg-brand hover:bg-brand-hover text-white font-bold uppercase tracking-wider">
          <Save className="h-4 w-4 mr-2" /> {isEditing ? "Save Changes" : "Publish Content"}
        </Button>
      </div>
    </form>
  );
}
