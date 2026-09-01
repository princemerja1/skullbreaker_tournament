import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";

interface OrgPolicyViewProps {
  orgSlug: string;
  orgName: string;
  title: string;
  content: string | null;
  updatedAt?: string;
}

export function OrgPolicyView({ orgSlug, orgName, title, content, updatedAt }: OrgPolicyViewProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 pt-16 font-sans">
      <Link 
        href={`/o/${orgSlug}`}
        className="inline-flex items-center text-xs font-mono text-zinc-500 hover:text-white transition-colors mb-6 uppercase tracking-wider"
      >
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to {orgName} Home
      </Link>

      <div className="mb-10 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-2 text-xs font-semibold text-brand tracking-wider uppercase mb-4">
          <Shield className="h-4 w-4" />
          {orgName} Official Document
        </div>
        <h1 className="text-3xl sm:text-5xl font-bold uppercase tracking-widest text-white">
          {title}
        </h1>
        {updatedAt && (
          <p className="mt-2 text-xs font-mono text-zinc-500 uppercase tracking-widest">
            Last Updated: {new Date(updatedAt).toLocaleDateString()}
          </p>
        )}
      </div>

      <div className="glass-card p-6 sm:p-10 border border-zinc-800 rounded-xl space-y-6 text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap font-sans">
        {content ? (
          content
        ) : (
          <p className="text-zinc-500 italic text-center font-mono">No custom policy text provided.</p>
        )}
      </div>
    </div>
  );
}
