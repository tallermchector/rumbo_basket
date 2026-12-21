"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print btn-press inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#0F3578] hover:text-[#0F3578] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] focus-visible:ring-offset-1"
    >
      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="hidden sm:inline">PDF A4</span>
    </button>
  );
}
