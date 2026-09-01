import { notFound } from "next/navigation";
import { getOrgAdminContext } from "@/lib/org-guard";
import { createServiceClient } from "@/lib/supabase/server";
import { Users2, UserPlus, Shield, Trash2, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inviteOrgAdmin, removeOrgAdmin, changeOrgAdminRole } from "@/app/actions/org-admin";
import { hasOrgPermission } from "@/lib/org-permissions";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ orgSlug: string }>;
}

export default async function OrgTeamManagementPage({ params }: Props) {
  const { orgSlug } = await params;
  const adminCtx = await getOrgAdminContext(orgSlug);

  if (!adminCtx.allowed || !adminCtx.org) {
    notFound();
  }

  const supabase = createServiceClient();
  const { data: roles } = await supabase
    .from("org_admin_roles")
    .select("id, user_id, role, created_at")
    .eq("org_id", adminCtx.org.id)
    .order("created_at", { ascending: true });

  const roleList = roles || [];
  const userIds = roleList.map(r => r.user_id);

  // Fetch emails for user IDs using auth admin
  let userEmailMap = new Map<string, string>();
  if (userIds.length > 0) {
    const { data: userData } = await supabase.auth.admin.listUsers();
    if (userData?.users) {
      for (const u of userData.users) {
        if (userIds.includes(u.id)) {
          userEmailMap.set(u.id, u.email || "Unknown");
        }
      }
    }
  }

  const isOwner = hasOrgPermission(adminCtx.role, "manage_team");

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto font-sans">
      <div className="mb-8">
        <h1 className="text-3xl font-bold uppercase tracking-widest text-white flex items-center gap-3">
          <Users2 className="h-7 w-7 text-brand" /> Team Management
        </h1>
        <p className="text-zinc-400 font-sans mt-1 text-sm">
          Manage access permissions and staff roles for <span className="font-bold text-white">{adminCtx.org.name}</span>.
        </p>
      </div>

      {isOwner && (
        <div className="glass-card p-6 border border-zinc-800 rounded-xl mb-8 space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-widest text-white flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-brand" /> Invite Team Member
          </h2>
          <form action={inviteOrgAdmin} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <input type="hidden" name="org_slug" value={orgSlug} />
            
            <div className="space-y-1">
              <Label htmlFor="email" className="text-xs text-zinc-300">User Email *</Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                placeholder="colleague@domain.com"
                className="bg-zinc-950 border-zinc-800 text-white text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="role" className="text-xs text-zinc-300">Role *</Label>
              <select
                id="role"
                name="role"
                defaultValue="org_admin"
                className="w-full h-9 px-3 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-white font-mono uppercase focus:border-brand"
              >
                <option value="org_admin">Org Admin (Full Manager)</option>
                <option value="org_moderator">Org Moderator (Verify Only)</option>
                <option value="org_owner">Org Owner (Full Owner)</option>
              </select>
            </div>

            <Button type="submit" className="bg-brand hover:bg-brand-hover text-white text-xs font-bold uppercase tracking-wider">
              Add Member
            </Button>
          </form>
        </div>
      )}

      <div className="glass-card border border-zinc-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-zinc-800 bg-zinc-900/60 font-mono text-xs uppercase tracking-wider font-bold text-zinc-400">
          Current Staff Members ({roleList.length})
        </div>
        <div className="divide-y divide-zinc-900 font-mono text-xs">
          {roleList.map((r) => {
            const email = userEmailMap.get(r.user_id) || r.user_id;
            const isCurrentUser = r.user_id === adminCtx.user?.id;

            return (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-zinc-900/40 transition-colors">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{email}</span>
                    {isCurrentUser && (
                      <span className="text-[10px] bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded font-bold uppercase">You</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                      r.role === 'org_owner' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      r.role === 'org_admin' ? 'bg-brand/10 text-brand border-brand/20' :
                      'bg-blue-500/10 text-blue-400 border-blue-500/20'
                    }`}>
                      {r.role.replace("org_", "")}
                    </span>
                    <span className="text-[10px] text-zinc-500">
                      Added: {new Date(r.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {isOwner && !isCurrentUser && (
                  <div className="flex items-center gap-2">
                    <form action={changeOrgAdminRole} className="flex items-center gap-2">
                      <input type="hidden" name="org_slug" value={orgSlug} />
                      <input type="hidden" name="role_id" value={r.id} />
                      <select
                        name="new_role"
                        defaultValue={r.role}
                        onChange={(e) => e.target.form?.requestSubmit()}
                        className="h-8 px-2 rounded bg-zinc-950 border border-zinc-800 text-[10px] text-white font-mono uppercase"
                      >
                        <option value="org_owner">Owner</option>
                        <option value="org_admin">Admin</option>
                        <option value="org_moderator">Moderator</option>
                      </select>
                    </form>

                    <form action={removeOrgAdmin}>
                      <input type="hidden" name="org_slug" value={orgSlug} />
                      <input type="hidden" name="role_id" value={r.id} />
                      <Button size="sm" variant="ghost" className="h-8 text-red-400 hover:text-white hover:bg-red-950/40">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
