"""
06_simulador_backtest.py
Motor reproducible de simulacion Monte Carlo (1.000 corridas) y Backtest estricto
sin fuga de datos para partidos de la Liga Uruguaya de Basquetbol (LUB 2026/2027).

Uso:
  python 06_simulador_backtest.py --partido 2919707
  python 06_simulador_backtest.py --partido 2919731 --simulaciones 1000 --semilla 2919731
  python 06_simulador_backtest.py --partido 2919707 --localia 2.0 --salida salida_fubb
"""

import argparse
import csv
import json
import os
import random
import statistics
from collections import defaultdict

DATA_DIR_DEFAULT = "salida_fubb"
FIXTURE_DEFAULT = "partidos_lub_26_27.csv"


def read_csv(path: str) -> list[dict]:
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def date_key(fecha_str: str) -> tuple[int, int, int]:
    """Ordenamiento cronologico hemisferio sur (ago-dic 2026, ene-jun 2027)."""
    s = str(fecha_str or "").strip()
    parts = s.split(".")
    if len(parts) == 2 and parts[0].isdigit() and parts[1].isdigit():
        d, m = int(parts[0]), int(parts[1])
        return (2026 if m >= 8 else 2027, m, d)
    return (9999, 99, 99)


def clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))


def percentile(sorted_vals: list, p: float):
    if not sorted_vals:
        return 0
    idx = min(len(sorted_vals) - 1, max(0, int(round((p / 100.0) * (len(sorted_vals) - 1)))))
    return sorted_vals[idx]


def stats_pack(arr: list) -> dict:
    s = sorted(arr)
    return {
        "mean": round(statistics.mean(s), 1),
        "med": round(statistics.median(s), 1),
        "min": s[0],
        "max": s[-1],
        "p10": percentile(s, 10),
        "p25": percentile(s, 25),
        "p75": percentile(s, 75),
        "p90": percentile(s, 90),
    }


def split_quarters(total_pts: int, q_weights=(0.25, 0.26, 0.24, 0.25)) -> list[int]:
    qs = []
    rem = total_pts
    for i in range(3):
        raw = total_pts * q_weights[i] + random.gauss(0, 3.1)
        val = max(8, min(rem - (3 - i) * 8, round(raw)))
        qs.append(val)
        rem -= val
    qs.append(max(8, rem))
    return qs


def agg_team(eq_rows: list[dict], team_name: str, allowed_ids: set[str]) -> dict:
    rows = [r for r in eq_rows if r["Equipo"] == team_name and r["ID_Partido"] in allowed_ids]
    rows.sort(key=lambda r: (date_key(r["Fecha"]), r["ID_Partido"]))
    n = len(rows)
    if n == 0:
        raise ValueError(f"Sin partidos previos suficientes para {team_name}")
    w = sum(int(float(r["Gano"])) for r in rows)
    pts = sum(float(r["PTS"]) for r in rows)
    ptsr = sum(float(r["PTS_Rival"]) for r in rows)
    fgm = sum(float(r["FGM"]) for r in rows)
    fga = sum(float(r["FGA"]) for r in rows)
    m3 = sum(float(r["3PM"]) for r in rows)
    a3 = sum(float(r["3PA"]) for r in rows)
    ftm = sum(float(r["FTM"]) for r in rows)
    fta = sum(float(r["FTA"]) for r in rows)
    tov = sum(float(r["TOV"]) for r in rows)
    poss = sum(float(r["Posesiones_Est"]) for r in rows)
    return {
        "pj": n,
        "w": w,
        "l": n - w,
        "ortg": round(pts / poss * 100.0, 1) if poss else 0.0,
        "drtg": round(ptsr / poss * 100.0, 1) if poss else 0.0,
        "pace": round(poss / n, 1),
        "efg": round((fgm + 0.5 * m3) / fga * 100.0, 1) if fga else 0.0,
        "p3": round((m3 / a3 * 100.0), 1) if a3 else 0.0,
        "tl": round((ftm / fta * 100.0), 1) if fta else 0.0,
        "tovPct": round(tov / poss * 100.0, 1) if poss else 0.0,
        "orbPct": round(sum(float(r["ORB%"]) for r in rows) / n, 1),
        "drbPct": round(sum(float(r["DRB%"]) for r in rows) / n, 1),
        "ftr": round(fta / fga * 100.0, 1) if fga else 0.0,
        "paint": round(sum(float(r["PTS_Pintura"]) for r in rows) / n, 1),
        "fb": round(sum(float(r["PTS_Contraataque"]) for r in rows) / n, 1),
        "ptst": round(sum(float(r["PTS_Tras_Perdida"]) for r in rows) / n, 1),
    }


def agg_players(box_rows: list[dict], team_name: str, allowed_ids: set[str], n_top: int = 8) -> list[dict]:
    groups = defaultdict(list)
    for b in box_rows:
        if b["Equipo"] == team_name and b["ID_Partido"] in allowed_ids:
            groups[b["Jugador"]].append(b)
    out = []
    for name, rows in groups.items():
        if len(rows) < 2:
            continue

        def col(k: str) -> list[float]:
            return [float(r[k]) for r in rows]

        def sd(vals: list[float], fb: float, lo: float, hi: float) -> float:
            return round(max(lo, min(hi, statistics.stdev(vals))), 2) if len(vals) >= 3 else fb

        pts_v, reb_v, ast_v, m3_v, tov_v, eff_v = (
            col("PTS"), col("REB"), col("AST"), col("3PM"), col("TOV"), col("EFF")
        )
        out.append({
            "name": name,
            "pos": rows[-1].get("Posicion") or "",
            "num": rows[-1].get("Camiseta") or "",
            "pj": len(rows),
            "pts": round(statistics.mean(pts_v), 1), "ptsSd": sd(pts_v, 4.5, 2.5, 7.0),
            "reb": round(statistics.mean(reb_v), 1), "rebSd": sd(reb_v, 2.5, 1.0, 4.5),
            "ast": round(statistics.mean(ast_v), 1), "astSd": sd(ast_v, 1.8, 0.7, 3.8),
            "m3": round(statistics.mean(m3_v), 1),   "m3Sd": sd(m3_v, 1.2, 0.5, 2.5),
            "tov": round(statistics.mean(tov_v), 1), "tovSd": sd(tov_v, 1.2, 0.5, 2.8),
            "eff": round(statistics.mean(eff_v), 1), "effSd": sd(eff_v, 5.5, 2.8, 9.0),
        })
    out.sort(key=lambda x: -x["pts"])
    return out[:n_top]


def run_simulation(partido_id: str, data_dir: str, fixture_path: str, n_sims: int, seed: int, home_adv: float) -> dict:
    partidos = read_csv(os.path.join(data_dir, "partidos.csv"))
    eq_rows = read_csv(os.path.join(data_dir, "equipos_por_partido.csv"))
    box_rows = read_csv(os.path.join(data_dir, "boxscore_jugadores.csv"))

    played_target = next((g for g in partidos if g["ID_Partido"] == partido_id), None)

    if played_target:
        mode = "backtest"
        target_key = date_key(played_target["Fecha"])
        pre_ids = {
            g["ID_Partido"] for g in partidos
            if g["ID_Partido"] != partido_id and date_key(g["Fecha"]) < target_key
        }
        loc_name = played_target["Local"]
        vis_name = played_target["Visitante"]
        fecha_target = played_target["Fecha"]
    else:
        mode = "future"
        pre_ids = {g["ID_Partido"] for g in partidos}
        if os.path.exists(fixture_path):
            fx = read_csv(fixture_path)
            ft = next((r for r in fx if str(r.get("ID_Partido", "")).strip() == partido_id), None)
            if not ft:
                raise ValueError(f"Partido {partido_id} no encontrado en partidos.csv ni en {fixture_path}")
            loc_name = ft["Local"]
            vis_name = ft["Visitante"]
            fecha_target = ft.get("Fecha", "")
        else:
            raise ValueError(f"Partido {partido_id} no encontrado y falta {fixture_path}")

    loc_pre = agg_team(eq_rows, loc_name, pre_ids)
    vis_pre = agg_team(eq_rows, vis_name, pre_ids)
    all_pre = [r for r in eq_rows if r["ID_Partido"] in pre_ids]
    lg_ortg = sum(float(r["PTS"]) for r in all_pre) / sum(float(r["Posesiones_Est"]) for r in all_pre) * 100.0

    exp_pace = (loc_pre["pace"] + vis_pre["pace"]) / 2.0
    l_ortg_base = loc_pre["ortg"] + (vis_pre["drtg"] - lg_ortg)
    v_ortg_base = vis_pre["ortg"] + (loc_pre["drtg"] - lg_ortg)

    loc_players = agg_players(box_rows, loc_name, pre_ids)
    vis_players = agg_players(box_rows, vis_name, pre_ids)

    random.seed(seed)
    games = []
    lp_all, vp_all, tot_all, mar_all, pace_all = [], [], [], [], []
    loc_wins = ot_cnt = close_cnt = blowout_cnt = 0
    lq_sums, vq_sums = [0, 0, 0, 0], [0, 0, 0, 0]

    p_sims = {
        pl["name"]: {"pts": [], "reb": [], "ast": [], "m3": [], "tov": [], "eff": []}
        for pl in loc_players + vis_players
    }

    for sid in range(1, n_sims + 1):
        pace = round(clamp(random.gauss(exp_pace, 3.2), 68.0, 88.0), 1)
        l_efg = round(clamp(random.gauss(loc_pre["efg"], 5.8), 34.0, 72.0), 1)
        v_efg = round(clamp(random.gauss(vis_pre["efg"], 5.8), 34.0, 72.0), 1)
        l_3p = round(clamp(random.gauss(loc_pre["p3"], 8.5), 12.0, 62.0), 1)
        v_3p = round(clamp(random.gauss(vis_pre["p3"], 8.5), 12.0, 62.0), 1)
        l_tov_pct = round(clamp(random.gauss(loc_pre["tovPct"], 3.8), 8.0, 29.0), 1)
        v_tov_pct = round(clamp(random.gauss(vis_pre["tovPct"], 3.8), 7.0, 29.0), 1)
        l_tov = max(4, round(pace * l_tov_pct / 100.0))
        v_tov = max(4, round(pace * v_tov_pct / 100.0))
        l_orb = round(clamp(random.gauss(loc_pre["orbPct"], 6.0), 16.0, 54.0), 1)
        v_orb = round(clamp(random.gauss(vis_pre["orbPct"], 6.0), 16.0, 54.0), 1)
        l_paint = max(18, round(random.gauss(loc_pre["paint"], 6.5)))
        v_paint = max(18, round(random.gauss(vis_pre["paint"], 6.5)))

        l_ortg_s = (
            l_ortg_base + (l_efg - loc_pre["efg"]) * 1.15
            - (l_tov_pct - loc_pre["tovPct"]) * 0.90
            + (l_orb - loc_pre["orbPct"]) * 0.35 + random.gauss(0, 4.2)
        )
        v_ortg_s = (
            v_ortg_base + (v_efg - vis_pre["efg"]) * 1.15
            - (v_tov_pct - vis_pre["tovPct"]) * 0.90
            + (v_orb - vis_pre["orbPct"]) * 0.35 + random.gauss(0, 4.2)
        )

        lp = max(52, round((l_ortg_s * pace / 100.0) + (home_adv / 2.0)))
        vp = max(52, round((v_ortg_s * pace / 100.0) - (home_adv / 2.0)))
        lq = split_quarters(lp)
        vq = split_quarters(vp)
        for i in range(4):
            lq_sums[i] += lq[i]
            vq_sums[i] += vq[i]

        ot = 0
        if lp == vp:
            ot = 1
            ot_cnt += 1
            ol = max(4, round(random.gauss(9.8, 3.0)))
            ov = max(4, round(random.gauss(9.8, 3.0)))
            if ol == ov:
                ol += random.choice([1, 2])
            lp += ol
            vp += ov

        margin = lp - vp  # positivo = gana local
        if margin > 0:
            loc_wins += 1
        if abs(margin) <= 5:
            close_cnt += 1
        if abs(margin) >= 15:
            blowout_cnt += 1

        lp_all.append(lp); vp_all.append(vp); tot_all.append(lp + vp)
        mar_all.append(margin); pace_all.append(pace)

        for tm_fac_base, pls in ((lp / max(50, l_ortg_base * exp_pace / 100.0), loc_players),
                                 (vp / max(50, v_ortg_base * exp_pace / 100.0), vis_players)):
            fac = clamp(tm_fac_base, 0.72, 1.30)
            for pl in pls:
                ps = p_sims[pl["name"]]
                ps["pts"].append(max(0, round(random.gauss(pl["pts"] * fac, pl["ptsSd"]))))
                ps["reb"].append(max(0, round(random.gauss(pl["reb"], pl["rebSd"]))))
                ps["ast"].append(max(0, round(random.gauss(pl["ast"], pl["astSd"]))))
                ps["m3"].append(max(0, round(random.gauss(pl["m3"] * fac, pl["m3Sd"]))))
                ps["tov"].append(max(0, round(random.gauss(pl["tov"], pl["tovSd"]))))
                ps["eff"].append(round(random.gauss(pl["eff"] * fac, pl["effSd"])))

        games.append({
            "Sim": sid, "Local_PTS": lp, "Visita_PTS": vp, "Dif_Loc_Vis": margin,
            "Pace": pace, "OT": ot,
            "Loc_eFG": l_efg, "Vis_eFG": v_efg, "Loc_3P": l_3p, "Vis_3P": v_3p,
            "Loc_TOV": l_tov, "Vis_TOV": v_tov,
            "Loc_Pintura": l_paint, "Vis_Pintura": v_paint,
            "L_Q1": lq[0], "L_Q2": lq[1], "L_Q3": lq[2], "L_Q4": lq[3],
            "V_Q1": vq[0], "V_Q2": vq[1], "V_Q3": vq[2], "V_Q4": vq[3],
        })

    real_eval = None
    if played_target:
        rl = int(played_target["PTS_Local"])
        rv = int(played_target["PTS_Visitante"])
        mean_l = statistics.mean(lp_all)
        mean_v = statistics.mean(vp_all)
        pred_loc_win = mean_l >= mean_v
        real_loc_win = rl >= rv
        real_eval = {
            "realLocalPts": rl,
            "realVisitaPts": rv,
            "realMargin": rl - rv,
            "realTotal": rl + rv,
            "acertoGanador": pred_loc_win == real_loc_win,
            "errorLocal": round(rl - mean_l, 1),
            "errorVisita": round(rv - mean_v, 1),
            "errorMargen": round((rl - rv) - (mean_l - mean_v), 1),
            "errorTotal": round((rl + rv) - (mean_l + mean_v), 1),
        }

    return {
        "meta": {
            "partidoId": partido_id,
            "fecha": fecha_target,
            "modo": mode,
            "partidosEntrenamiento": len(pre_ids),
            "simulaciones": n_sims,
            "semilla": seed,
            "localia": home_adv,
            "local": loc_name,
            "visitante": vis_name,
            "ligaOrtgPre": round(lg_ortg, 2),
        },
        "preGame": {"local": loc_pre, "visitante": vis_pre},
        "summary": {
            "localWins": loc_wins,
            "visitaWins": n_sims - loc_wins,
            "localWinPct": round(loc_wins / n_sims * 100.0, 1),
            "visitaWinPct": round((n_sims - loc_wins) / n_sims * 100.0, 1),
            "otCount": ot_cnt,
            "closeCount": close_cnt,
            "blowoutCount": blowout_cnt,
            "localPts": stats_pack(lp_all),
            "visitaPts": stats_pack(vp_all),
            "total": stats_pack(tot_all),
            "marginLocVis": stats_pack(mar_all),
            "pace": stats_pack(pace_all),
            "localQAvg": [round(x / n_sims, 1) for x in lq_sums],
            "visitaQAvg": [round(x / n_sims, 1) for x in vq_sums],
        },
        "players": {
            name: {k: stats_pack(v) for k, v in d.items()}
            for name, d in p_sims.items()
        },
        "realEvaluation": real_eval,
        "games": games,
    }


def main():
    parser = argparse.ArgumentParser(description="Simulador Monte Carlo y Backtest LUB 26/27")
    parser.add_argument("--partido", required=True, help="ID del partido FUBB (ej. 2919707 o 2919731)")
    parser.add_argument("--simulaciones", type=int, default=1000, help="Cantidad de corridas (default: 1000)")
    parser.add_argument("--semilla", type=int, default=20261221, help="Semilla aleatoria reproducible")
    parser.add_argument("--localia", type=float, default=2.0, help="Ventaja de localia en pts (default: 2.0)")
    parser.add_argument("--salida", default=DATA_DIR_DEFAULT, help="Carpeta con los CSV procesados")
    parser.add_argument("--fixture", default=FIXTURE_DEFAULT, help="CSV de fixture con partidos futuros")
    args = parser.parse_args()

    res = run_simulation(args.partido, args.salida, args.fixture, args.simulaciones, args.semilla, args.localia)

    os.makedirs(args.salida, exist_ok=True)
    out_json = os.path.join(args.salida, f"simulaciones_{args.partido}.json")
    out_csv = os.path.join(args.salida, f"simulaciones_{args.partido}.csv")

    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, indent=2)

    if res["games"]:
        with open(out_csv, "w", encoding="utf-8-sig", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=list(res["games"][0].keys()))
            writer.writeheader()
            writer.writerows(res["games"])

    m = res["meta"]
    s = res["summary"]
    print(f"[OK] {m['local']} vs {m['visitante']} (#{m['partidoId']}, modo={m['modo']}, PJ previos={m['partidosEntrenamiento']})")
    print(f"     Local win%: {s['localWinPct']}% | Visita win%: {s['visitaWinPct']}% | OT: {s['otCount']} | Cerrados(<=5): {s['closeCount']}")
    print(f"     Proy: {m['local']} {s['localPts']['mean']} - {s['visitaPts']['mean']} {m['visitante']} (Total {s['total']['mean']})")
    if res["realEvaluation"]:
        e = res["realEvaluation"]
        print(f"     REAL: {e['realLocalPts']} - {e['realVisitaPts']} | Acerto ganador: {e['acertoGanador']} | Err total: {e['errorTotal']:+} | Err margen: {e['errorMargen']:+}")
    print(f"     Exportado: {out_json} y {out_csv}")


if __name__ == "__main__":
    main()
