"""
05_ejecutar_pipeline.py
Orquestador maestro del pipeline FUBB / LUB 2026/2027 en orden correcto:
  01_descargar_base.py         -> Descarga JSON de FIBA LiveStats y genera CSV base
  02_analitica_pbp.py          -> Quintetos, duplas de asistencia, ATO, clutch y tiros asistidos
  03_zonificacion_tiros.py     -> 5 zonas FIBA, benchmarks de liga y perfiles por equipo/jugador
  04_reporte_scouting.py       -> Fichas colectivas e individuales HTML
  06_simulador_backtest.py     -> (Opcional: --simular <ID_Partido>) 1.000 simulaciones / backtest
  07_descargar_perfiles_fubb.py -> (Opcional: --perfiles) Bio y fotos oficiales desde fubb.org.uy

Ejemplos:
  python 05_ejecutar_pipeline.py
  python 05_ejecutar_pipeline.py --skip-download --simular 2919707
  python 05_ejecutar_pipeline.py --skip-download --simular 2919731 --perfiles --descargar-fotos
"""

import argparse
import subprocess
import sys


def run_step(label: str, cmd: list[str]) -> None:
    print(f"\n=== {label} ===")
    print(" ".join(cmd))
    res = subprocess.run(cmd, check=False)
    if res.returncode != 0:
        sys.exit(res.returncode)


def main():
    parser = argparse.ArgumentParser(description="Orquestador maestro LUB 2026/2027 (01 -> 07)")
    parser.add_argument("--skip-download", action="store_true", help="Omitir paso 01 si los CSV base ya existen")
    parser.add_argument("--skip-reports", action="store_true", help="Omitir paso 04 (HTML scouting)")
    parser.add_argument("--simular", help="Ejecutar paso 06 para un ID de partido (ej. 2919707 o 2919731)")
    parser.add_argument("--simulaciones", type=int, default=1000, help="Numero de corridas para paso 06")
    parser.add_argument("--perfiles", action="store_true", help="Ejecutar paso 07 (bio y fotos FUBB)")
    parser.add_argument("--descargar-fotos", action="store_true", help="Pasar --descargar-fotos al paso 07")
    parser.add_argument("--jugador-id", help="Probar paso 07 solo con un jugador (ej. 2830800)")
    args = parser.parse_args()

    py = sys.executable

    if not args.skip_download:
        run_step("01 · Descargar base FIBA LiveStats", [py, "01_descargar_base.py"])

    run_step("02 · Analítica Play-by-Play (quintetos, ATO, clutch, duplas)", [py, "02_analitica_pbp.py"])
    run_step("03 · Zonificación de tiros (5 zonas FIBA)", [py, "03_zonificacion_tiros.py"])

    if not args.skip_reports:
        run_step("04 · Reportes HTML de scouting", [py, "04_reporte_scouting.py"])

    if args.simular:
        run_step(
            f"06 · Simulador / Backtest #{args.simular}",
            [py, "06_simulador_backtest.py", "--partido", args.simular, "--simulaciones", str(args.simulaciones)],
        )

    if args.perfiles:
        cmd7 = [py, "07_descargar_perfiles_fubb.py"]
        if args.jugador_id:
            cmd7.extend(["--jugador-id", args.jugador_id])
        if args.descargar_fotos:
            cmd7.append("--descargar-fotos")
        run_step("07 · Perfiles bio y fotos oficiales FUBB", cmd7)

    print("\n[OK] Pipeline completado correctamente.")


if __name__ == "__main__":
    main()
