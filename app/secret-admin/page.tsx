import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { isAdminAuthenticated } from "@/lib/auth";
import {
  getSettings,
  getConfirmedTeamCount,
} from "@/lib/tournament";
import { getAdminTeams } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

export default async function SecretAdminPage() {
  if (!(await isAdminAuthenticated())) {
    redirect("/secret-admin/login");
  }

  const settings = await getSettings();
  const teams = await getAdminTeams();
  const registeredCount = await getConfirmedTeamCount();
  const totalRevenue = registeredCount * settings.entry_fee;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <AdminDashboard
        settings={settings}
        teams={teams}
        registeredCount={registeredCount}
        totalRevenue={totalRevenue}
      />
    </div>
  );
}
