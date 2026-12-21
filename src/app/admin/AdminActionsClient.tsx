"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AdminActionsClient({
  dbConfigured,
}: {
  dbConfigured: boolean;
}) {
  const router = useRouter();
  const [gameId, setGameId] = useState("");
  const [fecha, setFecha] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function runAction(url: string, body?: object) {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (!res.ok) {
        setStatus(`Error: ${String(json.error ?? res.statusText)}`);
      } else {
        setStatus(`OK: ${JSON.stringify(json)}`);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#DCE2EA] bg-white p-5">
        <h2 className="text-sm font-bold text-slate-900">Sincronizar partido FIBA LiveStats</h2>
        <p className="mt-1 text-xs text-slate-600">
          Consulta <code className="font-mono">data.json</code> directo en Genius Sports y
          actualiza PostgreSQL de forma idempotente por <code className="font-mono">game_id</code>.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <label htmlFor="sync-game-id" className="sr-only">
            ID de partido FIBA
          </label>
          <input
            id="sync-game-id"
            name="gameId"
            type="text"
            autoComplete="off"
            value={gameId}
            onChange={(e) => setGameId(e.target.value)}
            placeholder="ID_Partido (ej. 2919661)…"
            className="w-48 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
          />
          <label htmlFor="sync-fecha" className="sr-only">
            Fecha opcional DD.MM
          </label>
          <input
            id="sync-fecha"
            name="fecha"
            type="text"
            autoComplete="off"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            placeholder="Fecha DD.MM (opcional)…"
            className="w-44 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]"
          />
          <button
            type="button"
            disabled={busy || !dbConfigured || !gameId}
            onClick={() => runAction("/api/admin/sync", { gameId, fecha: fecha || undefined })}
            className="btn-press rounded-lg bg-[#0F3578] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#0B285C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-1 disabled:opacity-40"
          >
            Sincronizar partido
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#DCE2EA] bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">Sembrar PostgreSQL desde CSV</h2>
          <p className="mt-1 text-xs text-slate-600">
            Importa los 13 CSVs de <code className="font-mono">CSV_DATA_DIR</code> hacia
            PostgreSQL (incluye sanciones FUBB).
          </p>
          <button
            type="button"
            disabled={busy || !dbConfigured}
            onClick={() => runAction("/api/admin/import-csv")}
            className="mt-3 rounded-lg bg-[#0F766E] px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            Importar salida_fubb → Postgres
          </button>
        </div>

        <div className="rounded-xl border border-[#DCE2EA] bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">Mantenimiento y sesión</h2>
          <p className="mt-1 text-xs text-slate-600">
            Invalida la caché en memoria de CSVs y analítica avanzada en el servidor Next.js.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction("/api/admin/revalidate")}
              className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Revalidar caché
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-100"
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>

      {status && (
        <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 p-3 text-xs text-slate-100">
          {status}
        </pre>
      )}
    </div>
  );
}
