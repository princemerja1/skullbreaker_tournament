import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { Settings } from "@/types";

interface OverviewTabProps {
  settings: Settings;
  registeredCount: number;
  totalRevenue: number;
}

export function OverviewTab({ settings, registeredCount, totalRevenue }: OverviewTabProps) {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-white mb-4">Overview</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Total Teams</p>
            <p className="text-2xl font-bold">{registeredCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Slots Remaining</p>
            <p className="text-2xl font-bold text-brand">
              {Math.max(0, settings.max_teams - registeredCount)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Total Revenue</p>
            <p className="text-2xl font-bold">{formatCurrency(totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Status</p>
            <p className="text-2xl font-bold capitalize">
              {settings.tournament_status}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-zinc-500">Tournament Started</p>
            <p className="text-2xl font-bold">
              {settings.tournament_started ? "Live" : "Upcoming"}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
