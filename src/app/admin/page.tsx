import { getEnv } from "@/lib/env";
import { getActiveCsvDir, hasPbpCsv } from "@/lib/csv/loader";
import { getPartidos, getShotChartZonas } from "@/lib/data";
import { isDatabaseConfigured } from "@/db";
import { getAuthenticatedAdmin } from "@/lib/supabase/server";
import { AdminActionsClient } from "./AdminActionsClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const env = getEnv();
  const dbConfigured = isDatabaseConfigured();
  const auth = await getAuthenticatedAdmin();
  const gamesCount = getPartidos().length;
  const shotsCount = getShotChartZonas().length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCE2EA] pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Panel de Administración
          </h1>
          <p className="text-sm text-slate-600">
            Sesión: <span className="font-mono">{auth.user?.email ?? "No autenticado"}</span>
          </p>
        </div>
        <span className="rounded-full bg-[#EFF6FF] px-3 py-1 font-mono text-xs font-semibold text-[#0F3578]">
          DATA_SOURCE={env.DATA_SOURCE}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Fuente CSV</div>
          <div className="mt-1 truncate font-mono text-xs text-slate-800">{getActiveCsvDir()}</div>
        </div>
        <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Partidos</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900">{gamesCount}</div>
        </div>
        <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Tiros zonificados</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900">{shotsCount}</div>
        </div>
        <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">PBP / Postgres</div>
          <div className="mt-1 font-mono text-sm font-semibold text-slate-900">
            PBP: {hasPbpCsv() ? "Sí" : "No"} · DB: {dbConfigured ? "OK" : "Sin configurar"}
          </div>
        </div>
      </div>

      <AdminActionsClient dbConfigured={dbConfigured} />
    </div>
  );
}
