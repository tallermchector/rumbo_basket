"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AdminLoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const missingSetup = params.get("setup") === "missing";
  const nextPath = params.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Supabase Auth no está configurado en .env.local.");
        return;
      }
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (authError) {
        setError(authError.message);
        return;
      }
      router.push(nextPath);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <div className="rounded-xl border border-[#DCE2EA] bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-sm bg-[#0F3578]" />
          <h1 className="text-lg font-bold text-slate-900">Acceso Admin · LUB Analytics</h1>
        </div>
        <p className="mb-5 text-sm text-slate-600">
          Iniciá sesión con tu cuenta de administrador de <strong>Supabase Auth</strong> para
          sincronizar partidos FIBA LiveStats o importar CSVs a PostgreSQL.
        </p>

        {missingSetup && (
          <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <strong>Falta configurar Supabase Auth:</strong> definí{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (o{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>).
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-xs font-semibold text-slate-700">
              Correo electrónico
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:border-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]/30"
              placeholder="admin@club.uy…"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-xs font-semibold text-slate-700">
              Contraseña
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus-visible:border-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578]/30"
            />
          </div>
          {error && (
            <p role="alert" className="rounded bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="btn-press w-full rounded-lg bg-[#0F3578] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B285C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-1 disabled:opacity-50"
          >
            {loading ? "Ingresando…" : "Ingresar al Panel Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}
