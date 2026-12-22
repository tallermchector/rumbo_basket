"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Download,
  RefreshCw,
  Shuffle,
  SlidersHorizontal,
  Table2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import {
  evaluateAgainstActual,
  parseFibaDataJson,
  runMonteCarloFromSnapshot,
  type ActualGameData,
  type FormWindow,
  type HistogramBin,
  type PlayerSimulationSummary,
  type SimulatedGameRun,
  type SimulationSnapshot,
} from "@/lib/analytics/simulator-core";
import { formatFecha } from "@/lib/utils";

type TabKey = "simulador" | "backtest" | "jugadores" | "detalle";
type RunFilter = "all" | "local" | "visitante" | "close" | "ot" | "blowout";
type RunSortKey = "sim" | "homePts" | "awayPts" | "margin" | "total" | "pace";

const TABS: Array<{ key: TabKey; label: string; icon: React.ElementType }> = [
  { key: "simulador", label: "Simulador", icon: SlidersHorizontal },
  { key: "backtest", label: "Predicción vs. Real", icon: CheckCircle2 },
  { key: "jugadores", label: "Referentes", icon: Users },
  { key: "detalle", label: "Detalle 1.000 Sims", icon: Table2 },
];

const PAGE_SIZE = 25;

function signed(v: number, digits = 1): string {
  const s = v.toFixed(digits);
  return v > 0 ? `+${s}` : s;
}

function MarginHistogramSvg({
  bins,
  actualMargin,
  p10,
  p90,
  localName,
  visitanteName,
}: {
  bins: HistogramBin[];
  actualMargin: number | null;
  p10: number;
  p90: number;
  localName: string;
  visitanteName: string;
}) {
  const maxPct = Math.max(...bins.map((b) => b.pct), 1);
  const w = 640;
  const h = 210;
  const padL = 32;
  const padR = 16;
  const padT = 20;
  const padB = 34;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const barW = innerW / Math.max(1, bins.length);
  const minVal = bins[0]?.from ?? -30;
  const maxVal = bins[bins.length - 1]?.to ?? 30;
  const xFor = (val: number) =>
    padL + ((Math.max(minVal, Math.min(maxVal, val)) - minVal) / Math.max(1, maxVal - minVal)) * innerW;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[460px]" role="img" aria-label="Histograma de márgenes proyectados">
        {/* Banda P10-P90 */}
        <rect
          x={xFor(p10)}
          y={padT}
          width={Math.max(2, xFor(p90) - xFor(p10))}
          height={innerH}
          fill="#EBF1FB"
        />
        <line
          x1={xFor(0)}
          y1={padT}
          x2={xFor(0)}
          y2={padT + innerH}
          stroke="#94A3B8"
          strokeDasharray="3 3"
          strokeWidth="1.2"
        />
        {bins.map((b, i) => {
          const bh = (b.pct / maxPct) * innerH;
          const x = padL + i * barW + 2;
          const y = padT + innerH - bh;
          const isHome = b.from >= 0;
          return (
            <g key={b.label}>
              <rect
                x={x}
                y={y}
                width={Math.max(4, barW - 4)}
                height={bh}
                rx="2"
                fill={isHome ? "#0F3578" : "#B91C1C"}
                fillOpacity={0.86}
              >
                <title>{`${b.from} a ${b.to} pts: ${b.count} sims (${b.pct}%)`}</title>
              </rect>
              {i % 2 === 0 && (
                <text
                  x={x + (barW - 4) / 2}
                  y={h - 14}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#64748B"
                  fontFamily="var(--font-mono), monospace"
                >
                  {b.label}
                </text>
              )}
            </g>
          );
        })}
        {actualMargin !== null && (
          <g>
            <line
              x1={xFor(actualMargin)}
              y1={padT - 6}
              x2={xFor(actualMargin)}
              y2={padT + innerH}
              stroke="#0F766E"
              strokeWidth="2.4"
            />
            <text
              x={xFor(actualMargin)}
              y={11}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#0F766E"
              fontFamily="var(--font-mono), monospace"
            >
              Real {signed(actualMargin, 0)}
            </text>
          </g>
        )}
        <text x={padL} y={h - 2} fontSize="9.5" fill="#B91C1C" fontWeight="600">
          ← Gana {visitanteName}
        </text>
        <text x={w - padR} y={h - 2} fontSize="9.5" fill="#0F3578" fontWeight="600" textAnchor="end">
          Gana {localName} →
        </text>
      </svg>
    </div>
  );
}

function PlayerPtsComparisonSvg({ players }: { players: PlayerSimulationSummary[] }) {
  const rows = [...players]
    .sort((a, b) => b.pts.mean - a.pts.mean)
    .slice(0, 10);
  const maxVal = Math.max(
    ...rows.map((p) => Math.max(p.pts.p90, p.actual?.pts ?? 0)),
    15
  );
  const w = 640;
  const rowH = 28;
  const padL = 152;
  const padR = 72;
  const padT = 24;
  const h = padT + rows.length * rowH + 14;
  const innerW = w - padL - padR;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full min-w-[480px]" role="img" aria-label="Puntos proyectados versus reales">
        <text x={padL} y={13} fontSize="10" fill="#64748B" fontWeight="600">
          Simulado (barra) · P10–P90 (banda) · Real (punto teal)
        </text>
        <text x={w - 6} y={13} textAnchor="end" fontSize="9.5" fill="#64748B" fontWeight="600">
          Sim / Real
        </text>
        {rows.map((p, idx) => {
          const y = padT + idx * rowH;
          const projW = (p.pts.mean / maxVal) * innerW;
          const p10X = padL + (p.pts.p10 / maxVal) * innerW;
          const p90X = padL + (p.pts.p90 / maxVal) * innerW;
          const actualX = p.actual ? padL + (p.actual.pts / maxVal) * innerW : null;
          const fill = p.side === "local" ? "#0F3578" : "#B91C1C";
          return (
            <g key={`${p.equipo}-${p.jugador}`}>
              <text
                x={padL - 8}
                y={y + 15}
                textAnchor="end"
                fontSize="10.5"
                fill="#0F172A"
                fontWeight="600"
              >
                {p.jugador}
              </text>
              <rect x={padL} y={y + 6} width={innerW} height={11} rx="2" fill="#F1F5F9" />
              {/* Banda P10-P90 */}
              <rect
                x={p10X}
                y={y + 4}
                width={Math.max(2, p90X - p10X)}
                height={15}
                rx="2"
                fill={fill}
                fillOpacity={0.14}
              />
              {/* Media simulada */}
              <rect x={padL} y={y + 6} width={Math.max(2, projW)} height={11} rx="2" fill={fill} fillOpacity={0.86} />
              {/* Real */}
              {actualX !== null && (
                <circle cx={actualX} cy={y + 11.5} r={4.5} fill="#0F766E" stroke="#FFFFFF" strokeWidth="1.5">
                  <title>{`${p.jugador}: Sim ${p.pts.mean.toFixed(1)} (P10–P90 ${p.pts.p10.toFixed(0)}–${p.pts.p90.toFixed(0)}) · Real ${p.actual?.pts}`}</title>
                </circle>
              )}
              <text
                x={w - 6}
                y={y + 15}
                textAnchor="end"
                fontSize="10"
                fontFamily="var(--font-mono), monospace"
                fill="#334155"
              >
                {p.pts.mean.toFixed(1)}
                {p.actual ? (
                  <tspan fill="#0F766E" fontWeight="700">{` / ${p.actual.pts}`}</tspan>
                ) : null}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function PlayerHistogramSvg({ player }: { player: PlayerSimulationSummary }) {
  const bins = player.ptsHistogram;
  const maxPct = Math.max(...bins.map((b) => b.pct), 1);
  const w = 520;
  const h = 170;
  const padL = 24;
  const padR = 14;
  const padT = 18;
  const padB = 26;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const barW = innerW / Math.max(1, bins.length);
  const minVal = bins[0]?.from ?? 0;
  const maxVal = bins[bins.length - 1]?.to ?? 32;
  const xFor = (val: number) =>
    padL + ((Math.max(minVal, Math.min(maxVal, val)) - minVal) / Math.max(1, maxVal - minVal)) * innerW;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label={`Histograma de puntos de ${player.jugador}`}>
      {bins.map((b, i) => {
        const bh = (b.pct / maxPct) * innerH;
        const x = padL + i * barW + 2;
        const y = padT + innerH - bh;
        const isActualBin =
          player.actual !== null &&
          player.actual !== undefined &&
          player.actual.pts >= b.from &&
          player.actual.pts < b.to;
        return (
          <g key={b.label}>
            <rect
              x={x}
              y={y}
              width={Math.max(4, barW - 4)}
              height={bh}
              rx="2"
              fill={isActualBin ? "#0F766E" : player.side === "local" ? "#0F3578" : "#B91C1C"}
              fillOpacity={isActualBin ? 1 : 0.78}
            >
              <title>{`${b.from}–${b.to - 1} pts: ${b.count} sims (${b.pct}%)`}</title>
            </rect>
            <text
              x={x + (barW - 4) / 2}
              y={h - 10}
              textAnchor="middle"
              fontSize="9"
              fill="#64748B"
              fontFamily="var(--font-mono), monospace"
            >
              {b.from}
            </text>
          </g>
        );
      })}
      {player.actual && (
        <line
          x1={xFor(player.actual.pts)}
          y1={padT - 6}
          x2={xFor(player.actual.pts)}
          y2={padT + innerH}
          stroke="#0F766E"
          strokeWidth="2.2"
        />
      )}
    </svg>
  );
}

function ScoreScatterSvg({
  runs,
  actual,
  localName,
  visitanteName,
}: {
  runs: SimulatedGameRun[];
  actual: ActualGameData | null;
  localName: string;
  visitanteName: string;
}) {
  const sample = runs.length > 600 ? runs.filter((_, i) => i % 2 === 0) : runs;
  const allHome = runs.map((r) => r.homePts);
  const allAway = runs.map((r) => r.awayPts);
  const minS = Math.floor(Math.min(...allHome, ...allAway, actual?.ptsLocal ?? 999, actual?.ptsVisitante ?? 999) / 5) * 5;
  const maxS = Math.ceil(Math.max(...allHome, ...allAway, actual?.ptsLocal ?? 0, actual?.ptsVisitante ?? 0) / 5) * 5;
  const span = Math.max(20, maxS - minS);

  const w = 440;
  const h = 290;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const xFor = (v: number) => padL + ((v - minS) / span) * innerW;
  const yFor = (v: number) => padT + innerH - ((v - minS) / span) * innerH;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-[460px]" role="img" aria-label="Nube de marcadores simulados">
      <rect x={padL} y={padT} width={innerW} height={innerH} fill="#F8FAFC" stroke="#DCE2EA" />
      <line x1={xFor(minS)} y1={yFor(minS)} x2={xFor(maxS)} y2={yFor(maxS)} stroke="#94A3B8" strokeDasharray="3 3" />
      {sample.map((r) => (
        <circle
          key={r.sim}
          cx={xFor(r.awayPts)}
          cy={yFor(r.homePts)}
          r={2.1}
          fill={r.winner === "local" ? "#0F3578" : "#B91C1C"}
          fillOpacity={0.34}
        />
      ))}
      {actual && (
        <g>
          <circle
            cx={xFor(actual.ptsVisitante)}
            cy={yFor(actual.ptsLocal)}
            r={6}
            fill="#0F766E"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <text
            x={xFor(actual.ptsVisitante)}
            y={Math.max(12, yFor(actual.ptsLocal) - 9)}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="700"
            fill="#0F766E"
            fontFamily="var(--font-mono), monospace"
          >
            Real {actual.ptsLocal}-{actual.ptsVisitante}
          </text>
        </g>
      )}
      <text x={padL + innerW / 2} y={h - 6} textAnchor="middle" fontSize="10" fill="#475569">
        PTS {visitanteName}
      </text>
      <text
        x={12}
        y={padT + innerH / 2}
        textAnchor="middle"
        fontSize="10"
        fill="#475569"
        transform={`rotate(-90 12 ${padT + innerH / 2})`}
      >
        PTS {localName}
      </text>
    </svg>
  );
}

export function SimulatorClient({ snapshot }: { snapshot: SimulationSnapshot }) {
  const storageKey = `lub_sim_actual_${snapshot.partidoId}`;

  const [tab, setTab] = useState<TabKey>("simulador");
  const [form, setForm] = useState<FormWindow>("sea");
  const [homeAdv, setHomeAdv] = useState<number>(2.0);
  const [locAdj, setLocAdj] = useState<number>(0);
  const [visAdj, setVisAdj] = useState<number>(0);
  const defaultPace = useMemo(
    () => Math.round(((snapshot.homeSeason.pace + snapshot.awaySeason.pace) / 2) * 10) / 10,
    [snapshot]
  );
  const [pace, setPace] = useState<number>(defaultPace);
  const [seed, setSeed] = useState<number>(snapshot.partidoId);
  const [spotlightSim, setSpotlightSim] = useState<SimulatedGameRun | null>(null);

  // Manual actual override for future games (persisted in localStorage)
  const [manualActual, setManualActual] = useState<ActualGameData | null>(null);
  const [manualHomePts, setManualHomePts] = useState<string>("");
  const [manualAwayPts, setManualAwayPts] = useState<string>("");
  const [fibaJsonText, setFibaJsonText] = useState<string>("");
  const [importMsg, setImportMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (snapshot.actual) return;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as ActualGameData;
        if (typeof parsed.ptsLocal === "number" && typeof parsed.ptsVisitante === "number") {
          setManualActual(parsed);
          setManualHomePts(String(parsed.ptsLocal));
          setManualAwayPts(String(parsed.ptsVisitante));
        }
      }
    } catch {
      // Ignorar errores de localStorage (modo privado / cuota)
    }
  }, [snapshot.actual, storageKey]);

  const effectiveActual = snapshot.actual ?? manualActual;

  const result = useMemo(
    () =>
      runMonteCarloFromSnapshot(snapshot, {
        sims: 1000,
        seed,
        form,
        pace,
        homeAdv,
        locAdj,
        visAdj,
      }),
    [snapshot, seed, form, pace, homeAdv, locAdj, visAdj]
  );

  const enrichedPlayers = useMemo(() => {
    if (!effectiveActual) return result.players;
    const byKey = new Map(
      effectiveActual.players.map((ap) => [`${ap.equipo.toUpperCase()}::${ap.jugador.toUpperCase()}`, ap])
    );
    return result.players.map((p) => ({
      ...p,
      actual: p.actual ?? byKey.get(`${p.equipo.toUpperCase()}::${p.jugador.toUpperCase()}`) ?? null,
    }));
  }, [result.players, effectiveActual]);

  const evaluation = useMemo(() => {
    if (!effectiveActual) return null;
    return evaluateAgainstActual(result.summary, enrichedPlayers, effectiveActual);
  }, [result.summary, enrichedPlayers, effectiveActual]);

  // Selected player for histogram + side filter
  const [playerSideFilter, setPlayerSideFilter] = useState<"all" | "local" | "visitante">("all");
  const [selectedPlayerKey, setSelectedPlayerKey] = useState<string>(() =>
    result.players[0] ? `${result.players[0].equipo}::${result.players[0].jugador}` : ""
  );
  const visiblePlayers = useMemo(
    () =>
      playerSideFilter === "all"
        ? enrichedPlayers
        : enrichedPlayers.filter((p) => p.side === playerSideFilter),
    [enrichedPlayers, playerSideFilter]
  );
  const hasPlayerActuals = useMemo(
    () => enrichedPlayers.some((p) => p.actual !== null && p.actual !== undefined),
    [enrichedPlayers]
  );
  const selectedPlayer =
    enrichedPlayers.find((p) => `${p.equipo}::${p.jugador}` === selectedPlayerKey) ?? enrichedPlayers[0] ?? null;

  // Detail tab filter/sort/pagination
  const [runFilter, setRunFilter] = useState<RunFilter>("all");
  const [simSearch, setSimSearch] = useState<string>("");
  const [runSort, setRunSort] = useState<RunSortKey>("sim");
  const [runAsc, setRunAsc] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [selectedRun, setSelectedRun] = useState<SimulatedGameRun | null>(null);

  const filteredRuns = useMemo(() => {
    let list = result.runs;
    if (runFilter === "local") list = list.filter((r) => r.winner === "local");
    else if (runFilter === "visitante") list = list.filter((r) => r.winner === "visitante");
    else if (runFilter === "close") list = list.filter((r) => Math.abs(r.margin) <= 5);
    else if (runFilter === "ot") list = list.filter((r) => r.ot);
    else if (runFilter === "blowout") list = list.filter((r) => Math.abs(r.margin) >= 15);

    const q = simSearch.trim();
    if (q) {
      const n = Number(q);
      if (Number.isFinite(n)) list = list.filter((r) => String(r.sim).includes(q));
    }
    const copy = [...list];
    copy.sort((a, b) => (runAsc ? a[runSort] - b[runSort] : b[runSort] - a[runSort]));
    return copy;
  }, [result.runs, runFilter, simSearch, runSort, runAsc]);

  const totalPages = Math.max(1, Math.ceil(filteredRuns.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRuns = filteredRuns.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleSaveManualActual(e: React.FormEvent) {
    e.preventDefault();
    const hp = Number(manualHomePts);
    const vp = Number(manualAwayPts);
    if (!Number.isFinite(hp) || !Number.isFinite(vp) || hp < 0 || vp < 0) {
      setImportMsg({ type: "err", text: "Ingresá puntajes numéricos válidos." });
      return;
    }
    const obj: ActualGameData = {
      ptsLocal: Math.round(hp),
      ptsVisitante: Math.round(vp),
      enOt: false,
      local: { equipo: snapshot.local, pts: Math.round(hp) },
      visitante: { equipo: snapshot.visitante, pts: Math.round(vp) },
      players: [],
    };
    setManualActual(obj);
    setImportMsg({ type: "ok", text: "Marcador real guardado localmente." });
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(obj));
    } catch {
      // Ignorar
    }
  }

  function handleImportFibaJson() {
    try {
      const parsed = parseFibaDataJson(fibaJsonText, snapshot.local, snapshot.visitante);
      setManualActual(parsed);
      setManualHomePts(String(parsed.ptsLocal));
      setManualAwayPts(String(parsed.ptsVisitante));
      setImportMsg({
        type: "ok",
        text: `Importado data.json: ${parsed.ptsLocal}-${parsed.ptsVisitante} (${parsed.players.length} jugadores).`,
      });
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(parsed));
      } catch {
        // Ignorar
      }
    } catch (err) {
      setImportMsg({
        type: "err",
        text: err instanceof Error ? err.message : "No se pudo parsear el JSON.",
      });
    }
  }

  function handleClearManual() {
    setManualActual(null);
    setManualHomePts("");
    setManualAwayPts("");
    setImportMsg(null);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignorar
    }
  }

  function handleDownloadCsv() {
    const header = [
      "Sim",
      "PTS_Local",
      "PTS_Visita",
      "Margen",
      "Total",
      "Pace",
      "OT",
      "Ganador",
      "Q1_L",
      "Q2_L",
      "Q3_L",
      "Q4_L",
      "Q1_V",
      "Q2_V",
      "Q3_V",
      "Q4_V",
      "eFG_L",
      "eFG_V",
      "TOV_L",
      "TOV_V",
    ];
    const rows = result.runs.map((r) => [
      r.sim,
      r.homePts,
      r.awayPts,
      r.margin,
      r.total,
      r.pace,
      r.ot ? 1 : 0,
      r.winner,
      r.qHome[0],
      r.qHome[1],
      r.qHome[2],
      r.qHome[3],
      r.qAway[0],
      r.qAway[1],
      r.qAway[2],
      r.qAway[3],
      r.homeEfg,
      r.awayEfg,
      r.homeTov,
      r.awayTov,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `simulacion_${snapshot.partidoId}_${seed}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Scoreboard Hero */}
      <section className="rounded-xl border-2 border-slate-900 bg-white p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs text-slate-500">
          <span>{snapshot.fase} · {snapshot.sede} · {formatFecha(snapshot.fecha)}</span>
          <span className="font-mono tabular-nums">
            Base pre-partido: {snapshot.preGamesCount} partidos · Semilla {seed}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
          {/* Local */}
          <div className="text-center sm:text-left">
            <div className="text-xs font-semibold text-[#0F3578]">Local</div>
            <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              {snapshot.local}
            </h1>
            <div className="mt-1 flex items-baseline justify-center gap-2 sm:justify-start">
              <span className="font-display text-5xl font-extrabold leading-none tabular-nums text-[#0F3578]">
                {result.summary.homePts.mean.toFixed(1)}
              </span>
              <span className="rounded bg-[#EBF1FB] px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#0F3578]">
                {result.summary.homeWinPct.toFixed(1)}% G
              </span>
            </div>
          </div>

          {/* Centro */}
          <div className="flex flex-col items-center gap-1 border-y border-slate-100 py-3 sm:border-x sm:border-y-0 sm:px-6 sm:py-0">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Spread · Total
            </span>
            <span className="font-mono text-lg font-bold tabular-nums text-slate-900">
              {signed(result.summary.margin.mean)} · {result.summary.total.mean.toFixed(1)}
            </span>
            {effectiveActual && (
              <span className="mt-1 rounded bg-[#CCFBF1] px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#0F766E]">
                Real: {effectiveActual.ptsLocal}–{effectiveActual.ptsVisitante}
              </span>
            )}
          </div>

          {/* Visitante */}
          <div className="text-center sm:text-right">
            <div className="text-xs font-semibold text-[#B91C1C]">Visitante</div>
            <div className="font-display text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
              {snapshot.visitante}
            </div>
            <div className="mt-1 flex items-baseline justify-center gap-2 sm:justify-end">
              <span className="rounded bg-[#FEF2F2] px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-[#B91C1C]">
                {result.summary.awayWinPct.toFixed(1)}% G
              </span>
              <span className="font-display text-5xl font-extrabold leading-none tabular-nums text-[#B91C1C]">
                {result.summary.awayPts.mean.toFixed(1)}
              </span>
            </div>
          </div>
        </div>

        {/* Barra de probabilidad */}
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#B91C1C]" aria-hidden="true">
          <div
            className="bar-scale h-full w-full origin-left bg-[#0F3578]"
            style={{ transform: `scaleX(${Math.max(0.02, Math.min(0.98, result.summary.homeWinPct / 100))})` }}
          />
        </div>
      </section>

      {/* Tabs */}
      <nav
        aria-label="Secciones del simulador"
        className="no-print no-scrollbar -mx-1 flex flex-nowrap gap-1.5 overflow-x-auto border-b border-slate-200 px-1 pb-2 sm:flex-wrap sm:overflow-visible"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-current={active ? "page" : undefined}
              className={`btn-press inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3578] ${
                active
                  ? "bg-[#0F3578] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: SIMULADOR */}
      {tab === "simulador" && (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Controles */}
          <aside className="space-y-4 rounded-xl border border-[#DCE2EA] bg-white p-4 lg:col-span-4">
            <h2 className="font-display text-xl font-bold text-slate-900">Parámetros</h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm("sea")}
                className={`btn-press rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                  form === "sea"
                    ? "border-[#0F3578] bg-[#EBF1FB] text-[#0F3578]"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                Temporada previa
              </button>
              <button
                type="button"
                onClick={() => setForm("l5")}
                className={`btn-press rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                  form === "l5"
                    ? "border-[#0F3578] bg-[#EBF1FB] text-[#0F3578]"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                Últimos 5 PJ
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="flex justify-between font-medium text-slate-700">
                  <span>Ritmo (Pace)</span>
                  <span className="font-mono font-bold tabular-nums">{pace.toFixed(1)}</span>
                </span>
                <input
                  type="range"
                  min={62}
                  max={90}
                  step={0.5}
                  value={pace}
                  onChange={(e) => setPace(Number(e.target.value))}
                  className="mt-1 w-full accent-[#0F3578]"
                />
              </label>

              <label className="block">
                <span className="flex justify-between font-medium text-slate-700">
                  <span>Ventaja de localía (pts)</span>
                  <span className="font-mono font-bold tabular-nums">{signed(homeAdv)}</span>
                </span>
                <input
                  type="range"
                  min={-4}
                  max={8}
                  step={0.5}
                  value={homeAdv}
                  onChange={(e) => setHomeAdv(Number(e.target.value))}
                  className="mt-1 w-full accent-[#0F3578]"
                />
              </label>

              <label className="block">
                <span className="flex justify-between font-medium text-[#0F3578]">
                  <span>Ajuste ORtg {snapshot.local}</span>
                  <span className="font-mono font-bold tabular-nums">{signed(locAdj)}</span>
                </span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={locAdj}
                  onChange={(e) => setLocAdj(Number(e.target.value))}
                  className="mt-1 w-full accent-[#0F3578]"
                />
              </label>

              <label className="block">
                <span className="flex justify-between font-medium text-[#B91C1C]">
                  <span>Ajuste ORtg {snapshot.visitante}</span>
                  <span className="font-mono font-bold tabular-nums">{signed(visAdj)}</span>
                </span>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={visAdj}
                  onChange={(e) => setVisAdj(Number(e.target.value))}
                  className="mt-1 w-full accent-[#B91C1C]"
                />
              </label>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSeed((s) => s + 1);
                  setSpotlightSim(null);
                }}
                className="btn-press inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F3578] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0B285C]"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Re-simular 1.000 corridas
              </button>
              <button
                type="button"
                onClick={() => {
                  const idx = Math.floor(Math.random() * result.runs.length);
                  setSpotlightSim(result.runs[idx]);
                }}
                className="btn-press inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Simular 1 partido aleatorio
              </button>
            </div>

            {spotlightSim && (
              <div className="rounded-lg border border-[#0F3578]/20 bg-[#EBF1FB]/60 p-3 text-xs">
                <div className="flex items-center justify-between font-mono text-[11px] font-semibold text-[#0F3578]">
                  <span>Partido aleatorio · Sim #{spotlightSim.sim}</span>
                  <span>{spotlightSim.ot ? `${spotlightSim.otPeriods}OT` : "REG"}</span>
                </div>
                <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-slate-900">
                  {spotlightSim.homePts} – {spotlightSim.awayPts}
                </div>
                <div className="mt-1 font-mono text-[11px] tabular-nums text-slate-600">
                  Q1–Q4: {spotlightSim.qHome.join("-")} vs. {spotlightSim.qAway.join("-")}
                </div>
              </div>
            )}
          </aside>

          {/* Histograma + Tabla base */}
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Distribución de márgenes (P10–P90 sombreado)
                </h2>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  P10: {signed(result.summary.margin.p10)} · Med: {signed(result.summary.margin.median)} · P90: {signed(result.summary.margin.p90)}
                </span>
              </div>
              <MarginHistogramSvg
                bins={result.summary.marginHistogram}
                actualMargin={effectiveActual ? effectiveActual.ptsLocal - effectiveActual.ptsVisitante : null}
                p10={result.summary.margin.p10}
                p90={result.summary.margin.p90}
                localName={snapshot.local}
                visitanteName={snapshot.visitante}
              />
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#DCE2EA] bg-white p-4">
              <h2 className="mb-2 font-display text-xl font-bold text-slate-900">
                Base estadística pre-partido ({form === "l5" ? "Últimos 5 PJ" : "Temporada"})
              </h2>
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-900 text-slate-600">
                    <th className="py-2 text-left">Métrica</th>
                    <th className="py-2 text-right text-[#0F3578]">{snapshot.local} ({result.homeBase.pj} PJ)</th>
                    <th className="py-2 text-right text-[#B91C1C]">{snapshot.visitante} ({result.awayBase.pj} PJ)</th>
                    <th className="py-2 text-right text-slate-500">Media LUB</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {[
                    ["ORtg", result.homeBase.ortg.toFixed(1), result.awayBase.ortg.toFixed(1), result.league.ortg.toFixed(1)],
                    ["DRtg", result.homeBase.drtg.toFixed(1), result.awayBase.drtg.toFixed(1), result.league.drtg.toFixed(1)],
                    ["Pace", result.homeBase.pace.toFixed(1), result.awayBase.pace.toFixed(1), result.league.pace.toFixed(1)],
                    ["eFG%", `${result.homeBase.efg.toFixed(1)}%`, `${result.awayBase.efg.toFixed(1)}%`, `${result.league.efg.toFixed(1)}%`],
                    ["3P%", `${result.homeBase.p3Pct.toFixed(1)}%`, `${result.awayBase.p3Pct.toFixed(1)}%`, "—"],
                    ["TL%", `${result.homeBase.tlPct.toFixed(1)}%`, `${result.awayBase.tlPct.toFixed(1)}%`, "—"],
                    ["TOV%", `${result.homeBase.tov.toFixed(1)}%`, `${result.awayBase.tov.toFixed(1)}%`, `${result.league.tov.toFixed(1)}%`],
                    ["ORB%", `${result.homeBase.orb.toFixed(1)}%`, `${result.awayBase.orb.toFixed(1)}%`, `${result.league.orb.toFixed(1)}%`],
                    ["DRB%", `${result.homeBase.drb.toFixed(1)}%`, `${result.awayBase.drb.toFixed(1)}%`, "—"],
                    ["FTr", result.homeBase.ftr.toFixed(1), result.awayBase.ftr.toFixed(1), "—"],
                    ["PTS Pintura", result.homeBase.ptsPintura.toFixed(1), result.awayBase.ptsPintura.toFixed(1), "—"],
                    ["Contraataque", result.homeBase.ptsContraataque.toFixed(1), result.awayBase.ptsContraataque.toFixed(1), "—"],
                    ["Tras Pérdida", result.homeBase.ptsTrasPerdida.toFixed(1), result.awayBase.ptsTrasPerdida.toFixed(1), "—"],
                  ].map(([label, h, a, lg]) => (
                    <tr key={label}>
                      <td className="py-1.5 font-sans font-medium text-slate-700">{label}</td>
                      <td className="py-1.5 text-right font-semibold text-slate-900">{h}</td>
                      <td className="py-1.5 text-right font-semibold text-slate-900">{a}</td>
                      <td className="py-1.5 text-right text-slate-500">{lg}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PREDICCIÓN VS REAL */}
      {tab === "backtest" && (
        <div className="space-y-4">
          {evaluation && effectiveActual ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
                  <div className="text-xs font-medium text-slate-500">Veredicto ganador</div>
                  <div className={`mt-1 flex items-center gap-1.5 font-display text-2xl font-extrabold ${evaluation.correctWinner ? "text-[#0F766E]" : "text-[#B91C1C]"}`}>
                    {evaluation.correctWinner ? (
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-5 w-5" aria-hidden="true" />
                    )}
                    {evaluation.correctWinner ? "ACERTÓ GANADOR" : "FALLÓ GANADOR"}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
                  <div className="text-xs font-medium text-slate-500">Error total de puntos</div>
                  <div className="mt-1 font-display text-3xl font-extrabold tabular-nums text-slate-900">
                    {signed(evaluation.totalError)}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    Proy {evaluation.projectedTotal} vs. Real {evaluation.actualTotal}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
                  <div className="text-xs font-medium text-slate-500">Error en margen</div>
                  <div className="mt-1 font-display text-3xl font-extrabold tabular-nums text-slate-900">
                    {signed(evaluation.marginError)}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    Proy {signed(evaluation.projectedMargin)} vs. Real {signed(evaluation.actualMargin, 0)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
                  <div className="text-xs font-medium text-slate-500">MAE equipos / jugadores</div>
                  <div className="mt-1 font-display text-3xl font-extrabold tabular-nums text-slate-900">
                    {evaluation.teamMae.toFixed(1)}
                    <span className="ml-1.5 text-lg font-bold text-slate-500">
                      / {evaluation.playerPtsMae !== null ? evaluation.playerPtsMae.toFixed(1) : "—"}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-500">
                    {evaluation.totalInP10P90 ? "Total en P10–P90" : "Total fuera P10–P90"}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-[#DCE2EA] bg-white p-4">
                <h2 className="mb-2 font-display text-xl font-bold text-slate-900">
                  Comparativa equipo por equipo
                </h2>
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b-2 border-slate-900 text-slate-600">
                      <th className="py-2 text-left">Equipo</th>
                      <th className="py-2 text-right">Proy. media</th>
                      <th className="py-2 text-right">Rango P10–P90</th>
                      <th className="py-2 text-right">Real</th>
                      <th className="py-2 text-right">Desvío</th>
                      <th className="py-2 text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {[
                      {
                        name: snapshot.local,
                        m: result.summary.homePts,
                        real: effectiveActual.ptsLocal,
                        inRange: evaluation.homeInP10P90,
                      },
                      {
                        name: snapshot.visitante,
                        m: result.summary.awayPts,
                        real: effectiveActual.ptsVisitante,
                        inRange: evaluation.awayInP10P90,
                      },
                    ].map((row) => (
                      <tr key={row.name}>
                        <td className="py-2 font-sans font-semibold text-slate-900">{row.name}</td>
                        <td className="py-2 text-right">{row.m.mean.toFixed(1)}</td>
                        <td className="py-2 text-right text-slate-500">
                          {row.m.p10.toFixed(0)}–{row.m.p90.toFixed(0)}
                        </td>
                        <td className="py-2 text-right font-bold text-slate-900">{row.real}</td>
                        <td className="py-2 text-right">{signed(row.real - row.m.mean)}</td>
                        <td className="py-2 text-right">
                          <span
                            className={`rounded px-2 py-0.5 font-sans text-[11px] font-semibold ${
                              row.inRange
                                ? "bg-[#CCFBF1] text-[#0F766E]"
                                : "bg-[#FEE2E2] text-[#B91C1C]"
                            }`}
                          >
                            {row.inRange ? "En rango" : "Fuera P10–P90"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-[#DCE2EA] bg-white p-5 text-sm text-slate-600">
              Este partido aún no tiene planilla oficial en <code className="font-mono text-xs">data/partidos.csv</code>.
              Podés cargar el marcador real manualmente o pegar el JSON oficial de FIBA LiveStats abajo para auditar la simulación.
            </div>
          )}

          {snapshot.mode === "future" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <form onSubmit={handleSaveManualActual} className="space-y-3 rounded-xl border border-[#DCE2EA] bg-white p-4">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Carga manual del marcador real
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-medium text-slate-700">
                    PTS {snapshot.local}
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={manualHomePts}
                      onChange={(e) => setManualHomePts(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-sm"
                    />
                  </label>
                  <label className="text-xs font-medium text-slate-700">
                    PTS {snapshot.visitante}
                    <input
                      type="number"
                      min={0}
                      max={200}
                      value={manualAwayPts}
                      onChange={(e) => setManualAwayPts(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-sm"
                    />
                  </label>
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="btn-press rounded-lg bg-[#0F3578] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B285C]"
                  >
                    Guardar y evaluar
                  </button>
                  {manualActual && (
                    <button
                      type="button"
                      onClick={handleClearManual}
                      className="btn-press rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      Limpiar
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-3 rounded-xl border border-[#DCE2EA] bg-white p-4">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Importar data.json de FIBA LiveStats
                </h3>
                <p className="text-[11px] text-slate-500">
                  Fuente oficial:{" "}
                  <code className="break-all font-mono">
                    https://fibalivestats.dcd.shared.geniussports.com/data/{snapshot.partidoId}/data.json
                  </code>
                </p>
                <textarea
                  rows={4}
                  value={fibaJsonText}
                  onChange={(e) => setFibaJsonText(e.target.value)}
                  placeholder="Pegá aquí el contenido de data.json…"
                  className="w-full rounded-lg border border-slate-200 p-2 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={handleImportFibaJson}
                  className="btn-press rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  Parsear y evaluar data.json
                </button>
              </div>
            </div>
          )}

          {importMsg && (
            <p
              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                importMsg.type === "ok"
                  ? "bg-[#CCFBF1] text-[#0F766E]"
                  : "bg-[#FEE2E2] text-[#B91C1C]"
              }`}
              role="status"
            >
              {importMsg.text}
            </p>
          )}
        </div>
      )}

      {/* TAB 3: REFERENTES (JUGADORES) */}
      {tab === "jugadores" && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-[#DCE2EA] bg-white p-4 lg:col-span-7">
              <h2 className="mb-2 font-display text-xl font-bold text-slate-900">
                PTS simulados vs. reales (Top 10 referentes)
              </h2>
              <PlayerPtsComparisonSvg players={visiblePlayers} />
            </div>

            <div className="rounded-xl border border-[#DCE2EA] bg-white p-4 lg:col-span-5">
              {selectedPlayer ? (
                <>
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div>
                      <span className={`text-[11px] font-semibold ${selectedPlayer.side === "local" ? "text-[#0F3578]" : "text-[#B91C1C]"}`}>
                        {selectedPlayer.equipo} · #{selectedPlayer.camiseta} · {selectedPlayer.posicion}
                      </span>
                      <h2 className="font-display text-2xl font-bold leading-tight text-slate-900">
                        {selectedPlayer.jugador}
                      </h2>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-lg font-bold tabular-nums text-slate-900">
                        {selectedPlayer.pts.mean.toFixed(1)}
                        {selectedPlayer.actual && (
                          <span className="ml-1.5 text-[#0F766E]">/ {selectedPlayer.actual.pts}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        PTS Sim{selectedPlayer.actual ? " / Real" : ""}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5">
                    <PlayerHistogramSvg player={selectedPlayer} />
                  </div>

                  {/* Ficha comparativa Real vs. Simulado en las 6 métricas */}
                  <table className="mt-3 w-full border-collapse text-[11px] font-mono tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 font-sans text-slate-500">
                        <th className="py-1 text-left font-semibold">Stat</th>
                        <th className="py-1 text-right font-semibold">Sim</th>
                        <th className="py-1 text-right font-semibold">P10–P90</th>
                        <th className="py-1 text-right font-semibold text-[#0F766E]">Real</th>
                        <th className="py-1 text-right font-semibold">Δ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(
                        [
                          ["PTS", selectedPlayer.pts, selectedPlayer.actual?.pts, false],
                          ["REB", selectedPlayer.reb, selectedPlayer.actual?.reb, false],
                          ["AST", selectedPlayer.ast, selectedPlayer.actual?.ast, false],
                          ["3PM", selectedPlayer.p3m, selectedPlayer.actual?.p3m, false],
                          ["TOV", selectedPlayer.tov, selectedPlayer.actual?.tov, true],
                          ["EFF", selectedPlayer.eff, selectedPlayer.actual?.eff, false],
                        ] as const
                      ).map(([label, metric, realVal, lowerIsBetter]) => {
                        const hasReal = realVal !== undefined && realVal !== null;
                        const delta = hasReal ? realVal - metric.mean : null;
                        const goodDelta =
                          delta === null
                            ? false
                            : lowerIsBetter
                              ? delta <= 0
                              : delta >= 0;
                        return (
                          <tr key={label}>
                            <td className="py-1 font-sans font-semibold text-slate-700">{label}</td>
                            <td className="py-1 text-right font-semibold text-slate-900">
                              {metric.mean.toFixed(1)}
                            </td>
                            <td className="py-1 text-right text-slate-500">
                              {metric.p10.toFixed(0)}–{metric.p90.toFixed(0)}
                            </td>
                            <td className="py-1 text-right font-bold text-[#0F766E]">
                              {hasReal ? realVal : "—"}
                            </td>
                            <td
                              className={`py-1 text-right font-semibold ${
                                delta === null
                                  ? "text-slate-400"
                                  : Math.abs(delta) < 0.5
                                    ? "text-slate-600"
                                    : goodDelta
                                      ? "text-[#0F766E]"
                                      : "text-[#B91C1C]"
                              }`}
                            >
                              {delta === null ? "—" : signed(delta)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </>
              ) : (
                <p className="text-sm text-slate-500">Sin jugadores suficientes previos (≥2 PJ).</p>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="no-print flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {(
                  [
                    ["all", "Todos"],
                    ["local", snapshot.local],
                    ["visitante", snapshot.visitante],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPlayerSideFilter(k)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                      playerSideFilter === k
                        ? k === "visitante"
                          ? "bg-[#B91C1C] text-white"
                          : "bg-[#0F3578] text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">
                {hasPlayerActuals ? (
                  <>
                    Arriba: <strong className="text-slate-800">Simulado</strong> · Abajo:{" "}
                    <strong className="text-[#0F766E]">Real</strong> · Clic en un jugador para abrir su distribución
                  </>
                ) : (
                  "Valores simulados (media y rango P10–P90 en PTS). Clic en un jugador para ver su histograma."
                )}
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#DCE2EA] bg-white">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-900 bg-slate-50 text-slate-600">
                    <th className="px-3 py-2.5 text-left">Jugador</th>
                    <th className="px-2 py-2.5 text-left">Equipo</th>
                    <th className="px-2 py-2.5 text-right">PTS</th>
                    <th className="px-2 py-2.5 text-right">REB</th>
                    <th className="px-2 py-2.5 text-right">AST</th>
                    <th className="px-2 py-2.5 text-right">3PM</th>
                    <th className="px-2 py-2.5 text-right">TOV</th>
                    <th className="px-2 py-2.5 text-right">EFF</th>
                    {hasPlayerActuals && (
                      <th className="px-2.5 py-2.5 text-right">Δ PTS</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {visiblePlayers.map((p) => {
                    const key = `${p.equipo}::${p.jugador}`;
                    const active = selectedPlayer && key === `${selectedPlayer.equipo}::${selectedPlayer.jugador}`;
                    const ptsDelta = p.actual ? p.actual.pts - p.pts.mean : null;
                    const ptsInBand =
                      p.actual !== null &&
                      p.actual !== undefined &&
                      p.actual.pts >= p.pts.p10 &&
                      p.actual.pts <= p.pts.p90;

                    const renderPair = (simVal: number, realVal?: number) => (
                      <div className="leading-tight">
                        <div className="font-semibold text-slate-900">{simVal.toFixed(1)}</div>
                        {hasPlayerActuals && (
                          <div className={`text-[11px] font-bold ${realVal !== undefined ? "text-[#0F766E]" : "text-slate-300"}`}>
                            {realVal !== undefined ? realVal : "—"}
                          </div>
                        )}
                      </div>
                    );

                    return (
                      <tr
                        key={key}
                        onClick={() => setSelectedPlayerKey(key)}
                        className={`cursor-pointer transition-colors ${
                          active ? "bg-[#EBF1FB]" : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="whitespace-nowrap px-3 py-2 font-sans font-semibold text-slate-900">
                          <div>{p.jugador}</div>
                          <div className="font-mono text-[10px] font-normal text-slate-500">
                            P10–P90: {p.pts.p10.toFixed(0)}–{p.pts.p90.toFixed(0)}
                          </div>
                        </td>
                        <td className={`whitespace-nowrap px-2 py-2 font-sans text-[11px] font-medium ${p.side === "local" ? "text-[#0F3578]" : "text-[#B91C1C]"}`}>
                          {p.equipo}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right">
                          {renderPair(p.pts.mean, p.actual?.pts)}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right">
                          {renderPair(p.reb.mean, p.actual?.reb)}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right">
                          {renderPair(p.ast.mean, p.actual?.ast)}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right">
                          {renderPair(p.p3m.mean, p.actual?.p3m)}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right">
                          {renderPair(p.tov.mean, p.actual?.tov)}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right">
                          {renderPair(p.eff.mean, p.actual?.eff)}
                        </td>
                        {hasPlayerActuals && (
                          <td className="whitespace-nowrap px-2.5 py-2 text-right">
                            {ptsDelta !== null ? (
                              <span
                                className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${
                                  ptsInBand
                                    ? "bg-[#CCFBF1] text-[#0F766E]"
                                    : "bg-[#FEE2E2] text-[#B91C1C]"
                                }`}
                              >
                                {signed(ptsDelta)}
                              </span>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DETALLE 1.000 SIMS */}
      {tab === "detalle" && (
        <div className="space-y-4">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-[#DCE2EA] bg-white p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Ganador proyectado</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#0F3578]">
                {result.summary.homeWinPct >= 50 ? snapshot.local : snapshot.visitante}{" "}
                {Math.max(result.summary.homeWinPct, result.summary.awayWinPct).toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#DCE2EA] bg-white p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Cerrados (≤5 pts)</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-slate-900">
                {result.summary.closeGamesPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#DCE2EA] bg-white p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Palizas (≥15 pts)</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-slate-900">
                {result.summary.blowoutsPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#DCE2EA] bg-white p-3.5">
              <div className="text-[11px] font-medium text-slate-500">Prórroga (OT)</div>
              <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-slate-900">
                {result.summary.otPct.toFixed(1)}%
              </div>
            </div>
          </div>

          {/* Nube + Cuartos + Resumen */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="flex flex-col items-center rounded-xl border border-[#DCE2EA] bg-white p-4 lg:col-span-6">
              <h2 className="mb-2 self-start font-display text-xl font-bold text-slate-900">
                Nube de marcadores ({snapshot.local} vs. {snapshot.visitante})
              </h2>
              <ScoreScatterSvg
                runs={result.runs}
                actual={effectiveActual}
                localName={snapshot.local}
                visitanteName={snapshot.visitante}
              />
            </div>

            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
                <h3 className="mb-2 flex items-center gap-1.5 font-display text-lg font-bold text-slate-900">
                  <Activity className="h-4 w-4 text-[#0F3578]" aria-hidden="true" />
                  Promedios por cuarto (Q1–Q4)
                </h3>
                <table className="w-full border-collapse text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 text-left font-sans">Equipo</th>
                      <th className="py-1.5 text-right">Q1</th>
                      <th className="py-1.5 text-right">Q2</th>
                      <th className="py-1.5 text-right">Q3</th>
                      <th className="py-1.5 text-right">Q4</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-1.5 font-sans font-semibold text-[#0F3578]">{snapshot.local}</td>
                      {result.summary.avgQuartersHome.map((q, i) => (
                        <td key={i} className="py-1.5 text-right">{q.toFixed(1)}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-1.5 font-sans font-semibold text-[#B91C1C]">{snapshot.visitante}</td>
                      {result.summary.avgQuartersAway.map((q, i) => (
                        <td key={i} className="py-1.5 text-right">{q.toFixed(1)}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-[#DCE2EA] bg-white p-4">
                <h3 className="mb-2 flex items-center gap-1.5 font-display text-lg font-bold text-slate-900">
                  <BarChart3 className="h-4 w-4 text-[#0F3578]" aria-hidden="true" />
                  Resumen estadístico (1.000 corridas)
                </h3>
                <table className="w-full border-collapse text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1.5 text-left font-sans">Serie</th>
                      <th className="py-1.5 text-right">Media</th>
                      <th className="py-1.5 text-right">Med</th>
                      <th className="py-1.5 text-right">P10–P90</th>
                      <th className="py-1.5 text-right">Mín–Máx</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[
                      [snapshot.local, result.summary.homePts],
                      [snapshot.visitante, result.summary.awayPts],
                      ["Margen", result.summary.margin],
                      ["Total", result.summary.total],
                    ].map(([label, m]) => {
                      const stat = m as typeof result.summary.homePts;
                      return (
                        <tr key={label as string}>
                          <td className="py-1.5 font-sans font-semibold text-slate-800">{label as string}</td>
                          <td className="py-1.5 text-right font-bold">{stat.mean.toFixed(1)}</td>
                          <td className="py-1.5 text-right">{stat.median.toFixed(1)}</td>
                          <td className="py-1.5 text-right text-slate-600">{stat.p10.toFixed(0)}–{stat.p90.toFixed(0)}</td>
                          <td className="py-1.5 text-right text-slate-500">{stat.min.toFixed(0)}–{stat.max.toFixed(0)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Filtros + Descarga CSV */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", "Todos"],
                  ["local", "Gana Local"],
                  ["visitante", "Gana Visita"],
                  ["close", "Cerrados"],
                  ["ot", "OT"],
                  ["blowout", "Paliza"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setRunFilter(k);
                    setPage(1);
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    runFilter === k
                      ? "bg-[#0F3578] text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="search"
                value={simSearch}
                onChange={(e) => {
                  setSimSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar Sim #…"
                className="w-28 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs"
              />
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="btn-press inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                CSV
              </button>
            </div>
          </div>

          {selectedRun && (
            <div className="rounded-xl border border-[#0F3578]/30 bg-[#EBF1FB]/50 p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono font-bold text-[#0F3578]">
                  Detalle Sim #{selectedRun.sim} {selectedRun.ot ? `· ${selectedRun.otPeriods}OT` : ""}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRun(null)}
                  aria-label="Cerrar detalle"
                  className="rounded p-0.5 text-slate-500 hover:text-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-4 font-mono tabular-nums text-slate-800">
                <span><strong>{snapshot.local}:</strong> {selectedRun.homePts} ({selectedRun.qHome.join("-")})</span>
                <span><strong>{snapshot.visitante}:</strong> {selectedRun.awayPts} ({selectedRun.qAway.join("-")})</span>
                <span>Pace: {selectedRun.pace}</span>
                <span>eFG%: {selectedRun.homeEfg}% / {selectedRun.awayEfg}%</span>
                <span>TOV%: {selectedRun.homeTov}% / {selectedRun.awayTov}%</span>
                <span>Pintura: {selectedRun.homePintura} / {selectedRun.awayPintura}</span>
              </div>
            </div>
          )}

          {/* Tabla paginada */}
          <div className="overflow-x-auto rounded-xl border border-[#DCE2EA] bg-white">
            <table className="w-full border-collapse text-xs font-mono tabular-nums">
              <thead>
                <tr className="border-b-2 border-slate-900 bg-slate-50 text-slate-600">
                  {(
                    [
                      ["sim", "Sim #", "left"],
                      ["homePts", "Local", "right"],
                      ["awayPts", "Visita", "right"],
                      ["margin", "Margen", "right"],
                      ["total", "Total", "right"],
                      ["pace", "Pace", "right"],
                    ] as const
                  ).map(([key, label, align]) => (
                    <th key={key} className={`px-3 py-2 text-${align}`}>
                      <button
                        type="button"
                        onClick={() => {
                          if (runSort === key) setRunAsc((p) => !p);
                          else {
                            setRunSort(key);
                            setRunAsc(key === "sim");
                          }
                        }}
                        className="font-semibold hover:text-[#0F3578]"
                      >
                        {label} {runSort === key ? (runAsc ? "↑" : "↓") : ""}
                      </button>
                    </th>
                  ))}
                  <th className="px-3 py-2 text-center">OT</th>
                  <th className="px-3 py-2 text-right font-sans">Ganador</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRuns.map((r) => (
                  <tr
                    key={r.sim}
                    onClick={() => setSelectedRun(r)}
                    className="cursor-pointer hover:bg-[#EBF1FB]/60"
                  >
                    <td className="px-3 py-1.5 text-slate-500">#{r.sim}</td>
                    <td className="px-3 py-1.5 text-right font-semibold text-slate-900">{r.homePts}</td>
                    <td className="px-3 py-1.5 text-right font-semibold text-slate-900">{r.awayPts}</td>
                    <td className={`px-3 py-1.5 text-right font-bold ${r.margin > 0 ? "text-[#0F3578]" : "text-[#B91C1C]"}`}>
                      {signed(r.margin, 0)}
                    </td>
                    <td className="px-3 py-1.5 text-right">{r.total}</td>
                    <td className="px-3 py-1.5 text-right text-slate-600">{r.pace.toFixed(1)}</td>
                    <td className="px-3 py-1.5 text-center">{r.ot ? `${r.otPeriods}OT` : "—"}</td>
                    <td className="px-3 py-1.5 text-right font-sans font-semibold text-slate-700">
                      {r.winner === "local" ? snapshot.local : snapshot.visitante}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="no-print flex items-center justify-between text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              {filteredRuns.length} sims · Página {safePage} de {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded border border-slate-200 bg-white px-2.5 py-1 font-semibold disabled:opacity-40"
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded border border-slate-200 bg-white px-2.5 py-1 font-semibold disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
