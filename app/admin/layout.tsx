import Link from "next/link";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { createClient } from "@/lib/supabase/server";
import { AdminLayoutClient } from "./admin-layout-client";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Command Center | CHARUSAT SPOURAL Esports",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Securely verify admin status using the Service Client
  const adminSupabase = createServiceClient();
  const { data: adminRole } = await adminSupabase
    .from('admin_roles')
    .select('role')
    .eq('user_id', user.id)
    .single();

  if (!adminRole) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="max-w-xl w-full glass-card p-8 border border-red-900/50 rounded-xl">
          <h1 className="text-2xl font-bold text-red-500 uppercase tracking-widest mb-4">Access Denied</h1>
          <p className="text-zinc-400 mb-6 font-sans">
            Your account is authenticated, but you do not have admin privileges.
          </p>
          <div className="mt-8 pt-6 border-t border-zinc-900">
             <Link href="/">
               <span className="text-brand hover:underline font-bold uppercase tracking-wider text-sm">Return Home</span>
             </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminLayoutClient>
      {children}
    </AdminLayoutClient>
  );
}
