"""
00_ejecutar_todo.py
Ejecuta TODO el pipeline LUB 2026/2027 en el orden correcto con un solo comando:
  0. 00_actualizar_fixture.py      (Actualiza partidos_lub_26_27.csv si existe)
  1. 01_descargar_base.py          (FIBA LiveStats JSON -> CSV base)
  2. 02_analitica_pbp.py           (Quintetos, ATO, clutch, duplas y tiros asistidos)
  3. 03_zonificacion_tiros.py      (5 zonas FIBA y benchmarks LUB)
  4. 04_reporte_scouting.py        (Fichas colectivas HTML para los 12 equipos)
  6. 06_simulador_backtest.py      (1.000 simulaciones del/los partido/s objetivo)
  7. 07_descargar_perfiles_fubb.py (Bio oficial + fotos PNG de jugadores)

Uso:
  python 00_ejecutar_todo.py
  python 00_ejecutar_todo.py --partidos 2919707 2919731
  python 00_ejecutar_todo.py --omitir 01 07
"""

import argparse
import csv
import os
import subprocess
import sys
import time


def detect_teams(tendencias_path: str = "salida_fubb/tendencias_pbp_equipo.csv") -> list[str]:
    if not os.path.exists(tendencias_path):
        return []
    teams: list[str] = []
    with open(tendencias_path, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            eq = str(r.get("Equipo", "")).strip()
            if eq:
                teams.append(eq)
    return teams


def detect_next_games(fixture_path: str = "partidos_lub_26_27.csv", played_path: str = "salida_fubb/partidos.csv") -> list[str]:
    played_ids: set[str] = set()
    if os.path.exists(played_path):
        with open(played_path, encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                if r.get("ID_Partido"):
                    played_ids.add(str(r["ID_Partido"]).strip())

    upcoming: list[str] = []
    if os.path.exists(fixture_path):
        with open(fixture_path, encoding="utf-8-sig", newline="") as f:
            for r in csv.DictReader(f):
                pid = str(r.get("ID_Partido", "")).strip()
                estado = str(r.get("Estado", "")).lower()
                if pid and pid not in played_ids and ("final" not in estado):
                    upcoming.append(pid)
    return upcoming[:3]


def run_step(code: str, title: str, cmd: list[str], required: bool = True) -> bool:
    t0 = time.time()
    print(f"\n[{code}] {title}")
    print(f"     $ {' '.join(cmd)}")
    if not os.path.exists(cmd[1]):
        print(f"     [SKIP] No se encontro {cmd[1]} en esta carpeta.")
        return not required

    res = subprocess.run(cmd, check=False)
    elapsed = time.time() - t0
    if res.returncode == 0:
        print(f"     [OK] Completado en {elapsed:.1f}s")
        return True

    print(f"     [ERROR] Codigo de salida {res.returncode} tras {elapsed:.1f}s")
    if required:
        print("\n[ABORTADO] Fallo un paso obligatorio del pipeline.")
        sys.exit(res.returncode)
    return False


def main():
    parser = argparse.ArgumentParser(description="Ejecuta todo el pipeline LUB 26/27 (00 -> 07) en orden.")
    parser.add_argument("--partidos", nargs="*", help="IDs de partidos a simular en paso 06 (ej. 2919707 2919731)")
    parser.add_argument("--equipos-scouting", nargs="*", help="Equipos para paso 04 (default: los 12 de LUB)")
    parser.add_argument("--simulaciones", type=int, default=1000, help="Corridas Monte Carlo para paso 06 (default: 1000)")
    parser.add_argument("--omitir", nargs="*", default=[], help="Codigos de pasos a omitir (ej. --omitir 01 07)")
    parser.add_argument("--sin-fotos", action="store_true", help="En paso 07 no descargar PNG locales (solo CSV con URLs)")
    parser.add_argument("--playwright", action="store_true", help="Usar Playwright en paso 07 para capturar todos los clubes/jugadores")
    args = parser.parse_args()

    skip = {s.zfill(2) for s in args.omitir}
    py = sys.executable
    t_total = time.time()
    status: list[tuple[str, str, bool]] = []

    print("=" * 64)
    print("  PIPELINE COMPLETO LUB 2026/2027 (00 -> 07)")
    print("=" * 64)

    # Paso 00 opcional si existe 00_actualizar_fixture.py
    if "00" not in skip and os.path.exists("00_actualizar_fixture.py"):
        ok = run_step("00", "Actualizar fixture partidos_lub_26_27.csv", [py, "00_actualizar_fixture.py"], required=False)
        status.append(("00", "Actualizar fixture", ok))

    core_steps = [
        ("01", "Descargar JSON FIBA LiveStats y CSV base", [py, "01_descargar_base.py"], True),
        ("02", "Analitica Play-by-Play (quintetos, ATO, clutch, duplas)", [py, "02_analitica_pbp.py"], True),
        ("03", "Zonificacion de tiros (5 zonas FIBA)", [py, "03_zonificacion_tiros.py"], True),
    ]

    for code, title, cmd, req in core_steps:
        if code in skip:
            print(f"\n[{code}] Omitido por usuario.")
            continue
        ok = run_step(code, title, cmd, required=req)
        status.append((code, title, ok))

    # Paso 04: reportes colectivos pasando --equipo para cada club
    if "04" not in skip:
        equipos = args.equipos_scouting if args.equipos_scouting else detect_teams()
        if not equipos:
            print("\n[04] No se encontraron equipos en salida_fubb/tendencias_pbp_equipo.csv.")
            status.append(("04", "Reportes HTML de scouting", False))
        else:
            all_ok = True
            for eq in equipos:
                cmd4 = [py, "04_reporte_scouting.py", "--equipo", eq, "--links-jugadores"]
                ok = run_step("04", f"Reporte HTML de scouting: {eq}", cmd4, required=False)
                if not ok:
                    all_ok = False
            status.append(("04", f"Reportes HTML ({len(equipos)} equipos)", all_ok))
    else:
        print("\n[04] Omitido por usuario.")

    # Paso 06: simulaciones / backtests
    if "06" not in skip:
        target_ids = args.partidos if args.partidos else detect_next_games()
        if not target_ids:
            print("\n[06] No se detectaron partidos pendientes en partidos_lub_26_27.csv (usa --partidos <ID>).")
        else:
            for pid in target_ids:
                cmd6 = [py, "06_simulador_backtest.py", "--partido", pid, "--simulaciones", str(args.simulaciones)]
                ok = run_step("06", f"Simulacion / Backtest #{pid} ({args.simulaciones} corridas)", cmd6, required=False)
                status.append((f"06:{pid}", f"Simulador #{pid}", ok))
    else:
        print("\n[06] Omitido por usuario.")

    # Paso 07: bio y fotos oficiales FUBB
    if "07" not in skip:
        cmd7 = [py, "07_descargar_perfiles_fubb.py"]
        if not args.sin_fotos:
            cmd7.append("--descargar-fotos")
        if args.playwright:
            cmd7.append("--playwright")
        ok = run_step("07", "Bio y fotos oficiales desde fubb.org.uy", cmd7, required=False)
        status.append(("07", "Perfiles y fotos FUBB", ok))
    else:
        print("\n[07] Omitido por usuario.")

    total_sec = time.time() - t_total
    print("\n" + "=" * 64)
    print(f"  RESUMEN FINAL ({total_sec:.1f}s)")
    print("=" * 64)
    for code, title, ok in status:
        print(f"  {'OK  ' if ok else 'WARN'} [{code}] {title}")
    print("\nSalidas en: salida_fubb/ y reportes_scouting/")


if __name__ == "__main__":
    main()