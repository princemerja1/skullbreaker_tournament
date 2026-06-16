import Link from "next/link";
import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { createClient } from "@/lib/supabase/server";
import { LayoutDashboard, Trophy, Users, ShieldCheck, Gamepad2, Settings, LogOut, FileText, MessageSquare } from "lucide-react";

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
            Your account is authenticated, but you do not have admin privileges. To grant yourself access, run this SQL command in your Supabase dashboard:
          </p>
          <div className="bg-zinc-950 border border-zinc-800 p-4 rounded-lg overflow-x-auto">
            <code className="text-brand font-mono whitespace-pre text-sm">
{`INSERT INTO admin_roles (user_id, role) 
VALUES ('${user.id}', 'superadmin');`}
            </code>
          </div>
          <p className="text-sm text-zinc-500 mt-6">
            If you already ran this command, double check that the user ID above exactly matches the one in your database.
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
  const navItems = [
    { label: "Overview", href: "/admin", icon: LayoutDashboard },
    { label: "Tournaments", href: "/admin/tournaments", icon: Trophy },
    { label: "Matches", href: "/admin/matches", icon: Gamepad2 },
    { label: "CMS & Org", href: "/admin/cms", icon: FileText },
    { label: "Inbox", href: "/admin/inbox", icon: MessageSquare },
    { label: "Settings", href: "/admin/settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-black flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-zinc-950 border-b md:border-r border-zinc-900 flex flex-col flex-shrink-0">
        <div className="h-16 flex items-center px-6 border-b border-zinc-900">
          <Link href="/" className="font-bold text-xl uppercase tracking-widest text-white">
            SKB <span className="text-brand">Admin</span>
          </Link>
        </div>
        
        <nav className="flex-1 flex flex-row md:flex-col overflow-x-auto whitespace-nowrap scrollbar-none py-2 px-4 md:py-6 md:px-4 gap-2 md:gap-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className="flex items-center gap-3 px-4 py-3 text-sm font-bold uppercase tracking-wider text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-lg transition-colors group"
              >
                <Icon className="h-5 w-5 group-hover:text-brand transition-colors shrink-0" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
        
        <div className="hidden md:block p-4 border-t border-zinc-900">
          <button className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold uppercase tracking-wider text-zinc-500 hover:text-red-400 transition-colors">
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-[#050505]">
        {children}
      </main>
    </div>
  );
}
