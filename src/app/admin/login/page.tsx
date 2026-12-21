import { Suspense } from "react";
import { AdminLoginForm } from "./AdminLoginForm";

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-slate-500">Cargando…</div>}>
      <AdminLoginForm />
    </Suspense>
  );
}
