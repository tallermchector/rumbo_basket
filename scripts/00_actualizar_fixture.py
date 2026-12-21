"""
00_actualizar_fixture.py
Paso previo al 01: consulta el calendario oficial de la competencia FUBB / LUB
(competitionId=48785) para detectar partidos nuevos o resultados recien finalizados
y los fusiona sin duplicados en `partidos_lub_26_27.csv`.

Si no hay conexion o el endpoint cambia, conserva el CSV existente sin romper el pipeline.

Uso:
  python 00_actualizar_fixture.py
  python 00_actualizar_fixture.py --competition-id 48785 --csv partidos_lub_26_27.csv
"""

import argparse
import csv
import os
import re
from datetime import datetime
from urllib.parse import urljoin

import requests

CSV_FIELDS = [
    "Fecha",
    "Fase",
    "ID_Partido",
    "Local",
    "Visitante",
    "Resultado_o_Hora",
    "Estado",
    "Sede",
    "URL_Partido",
]

DEFAULT_COMP_ID = "48785"
DEFAULT_CSV = "partidos_lub_26_27.csv"
FUBB_BASE = "https://www.fubb.org.uy"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/128.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "es-UY,es;q=0.9,en;q=0.8",
}


def date_sort_key(fecha_str: str) -> tuple[int, int, int]:
    s = str(fecha_str or "").strip()
    m = re.match(r"^(\d{1,2})\.(\d{1,2})$", s)
    if m:
        d, mo = int(m.group(1)), int(m.group(2))
        return (2026 if mo >= 8 else 2027, mo, d)
    return (9999, 99, 99)


def format_dd_mm(raw_date: str) -> str:
    s = str(raw_date or "").strip()
    if re.match(r"^\d{2}\.\d{2}$", s):
        return s
    for fmt in ("%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M:%S", "%Y-%m-%d", "%d/%m/%Y"):
        try:
            dt = datetime.strptime(s[:19], fmt)
            return dt.strftime("%d.%m")
        except Exception:
            continue
    m = re.search(r"(\d{1,2})[./-](\d{1,2})", s)
    if m:
        return f"{int(m.group(1)):02d}.{int(m.group(2)):02d}"
    return s


def load_existing(csv_path: str) -> dict[str, dict]:
    by_id: dict[str, dict] = {}
    if not os.path.exists(csv_path):
        return by_id
    with open(csv_path, encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            pid = str(row.get("ID_Partido", "")).strip()
            if pid:
                by_id[pid] = {k: str(row.get(k, "") or "").strip() for k in CSV_FIELDS}
    return by_id


def fetch_from_fiba_json(comp_id: str) -> list[dict]:
    """Consulta el endpoint publico JSON de competencia de FIBA LiveStats."""
    url = f"https://fibalivestats.dcd.shared.geniussports.com/data/competition/{comp_id}.json"
    resp = requests.get(url, headers=HEADERS, timeout=20)
    resp.raise_for_status()
    data = resp.json()

    raw_matches = []
    if isinstance(data, list):
        raw_matches = data
    elif isinstance(data, dict):
        for key in ("matches", "games", "fixtures", "results", "data"):
            val = data.get(key)
            if isinstance(val, list):
                raw_matches = val
                break

    found: list[dict] = []
    for g in raw_matches:
        if not isinstance(g, dict):
            continue
        pid = str(g.get("matchId") or g.get("gameId") or g.get("id") or "").strip()
        if not pid.isdigit():
            continue

        loc = str(g.get("homeTeamName") or g.get("local") or g.get("home") or "").strip().upper()
        vis = str(g.get("awayTeamName") or g.get("visitante") or g.get("away") or "").strip().upper()
        raw_dt = str(g.get("matchTime") or g.get("date") or g.get("fecha") or "")
        fecha = format_dd_mm(raw_dt)
        sede = str(g.get("venueName") or g.get("venue") or g.get("sede") or "").strip()
        fase = str(g.get("roundName") or g.get("phase") or "Clasificatorio LUB 26/27").strip()

        sh = g.get("homeScore")
        sa = g.get("awayScore")
        status_raw = str(g.get("matchStatus") or g.get("status") or "").lower()
        if sh not in (None, "") and sa not in (None, "") and ("fin" in status_raw or "complete" in status_raw or int(float(sh)) + int(float(sa)) > 0):
            res_hora = f"{int(float(sh))}:{int(float(sa))}"
            estado = "Finalizado"
            url_p = f"{FUBB_BASE}/partido/{pid}"
        else:
            res_hora = str(g.get("time") or g.get("hora") or "A confirmar").strip()
            estado = "Programado"
            url_p = f"{FUBB_BASE}/partido/{pid}?prev=1"

        found.append({
            "Fecha": fecha,
            "Fase": fase,
            "ID_Partido": pid,
            "Local": loc,
            "Visitante": vis,
            "Resultado_o_Hora": res_hora,
            "Estado": estado,
            "Sede": sede,
            "URL_Partido": url_p,
        })
    return found


def fetch_from_fubb_calendar(comp_id: str) -> list[dict]:
    """Fallback HTML sobre el calendario oficial de fubb.org.uy para detectar IDs nuevos."""
    url = f"{FUBB_BASE}/calendario?competitionId={comp_id}"
    resp = requests.get(url, headers=HEADERS, timeout=20)
    resp.raise_for_status()
    html = resp.text

    ids = sorted(set(re.findall(r"/partido/(\d{6,8})", html)))
    found: list[dict] = []
    for pid in ids:
        found.append({
            "Fecha": "",
            "Fase": "Clasificatorio LUB 26/27",
            "ID_Partido": pid,
            "Local": "",
            "Visitante": "",
            "Resultado_o_Hora": "A confirmar",
            "Estado": "Programado",
            "Sede": "",
            "URL_Partido": f"{FUBB_BASE}/partido/{pid}?prev=1",
        })
    return found


def merge_and_save(csv_path: str, existing: dict[str, dict], incoming: list[dict]) -> tuple[int, int]:
    added = 0
    updated = 0

    for row in incoming:
        pid = row["ID_Partido"]
        if not pid:
            continue
        if pid not in existing:
            existing[pid] = row
            added += 1
        else:
            cur = existing[pid]
            changed = False
            # Actualizar de Programado -> Finalizado o completar campos vacios
            if row["Estado"] == "Finalizado" and cur["Estado"] != "Finalizado":
                cur["Estado"] = "Finalizado"
                cur["Resultado_o_Hora"] = row["Resultado_o_Hora"]
                cur["URL_Partido"] = f"{FUBB_BASE}/partido/{pid}"
                changed = True
            for k in ("Fecha", "Local", "Visitante", "Sede", "Fase"):
                if not cur.get(k) and row.get(k):
                    cur[k] = row[k]
                    changed = True
            if changed:
                updated += 1

    ordered = sorted(
        existing.values(),
        key=lambda r: (date_sort_key(r["Fecha"]), int(r["ID_Partido"]) if r["ID_Partido"].isdigit() else 0),
    )

    with open(csv_path, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_FIELDS)
        writer.writeheader()
        writer.writerows(ordered)

    return added, updated


def main():
    parser = argparse.ArgumentParser(description="Actualiza partidos_lub_26_27.csv buscando nuevos partidos FUBB")
    parser.add_argument("--competition-id", default=DEFAULT_COMP_ID, help="ID de competencia FUBB (default: 48785)")
    parser.add_argument("--csv", default=DEFAULT_CSV, help="Ruta al fixture CSV (default: partidos_lub_26_27.csv)")
    args = parser.parse_args()

    existing = load_existing(args.csv)
    print(f"[00] Fixture actual ({args.csv}): {len(existing)} partidos.")

    incoming: list[dict] = []
    try:
        print(f"[00] Consultando calendario FIBA LiveStats (competition/{args.competition_id}.json)...")
        incoming = fetch_from_fiba_json(args.competition_id)
        print(f"[00] FIBA JSON devolvio {len(incoming)} partidos.")
    except Exception as e:
        print(f"[WARN] FIBA JSON no disponible ({e}). Probando respaldo HTML en fubb.org.uy...")
        try:
            incoming = fetch_from_fubb_calendar(args.competition_id)
            print(f"[00] Calendario FUBB devolvio {len(incoming)} IDs.")
        except Exception as e2:
            print(f"[WARN] No se pudo consultar fubb.org.uy ({e2}).")
            if existing:
                print(f"[00] Se conserva {args.csv} sin cambios ({len(existing)} partidos).")
                return
            raise SystemExit(1)

    added, updated = merge_and_save(args.csv, existing, incoming)
    print(f"[OK] Fixture actualizado: +{added} nuevos, {updated} actualizados, {len(existing)} totales en {args.csv}.")


if __name__ == "__main__":
    main()