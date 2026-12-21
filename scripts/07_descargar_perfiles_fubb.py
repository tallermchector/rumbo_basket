"""
07_descargar_perfiles_fubb.py
Extrae bio oficial (Fecha de Nacimiento, Nacionalidad, Altura, Posicion, Camiseta)
y foto oficial (`img.player-face` de Genius Sports) de jugadores de la LUB
desde https://www.fubb.org.uy/jugador/{id}?competitionId=48785.

Uso rapido (probar un jugador):
  python 07_descargar_perfiles_fubb.py --jugador-id 2830800 --descargar-fotos

Uso completo (todos los clubes de la competicion 48785):
  python 07_descargar_perfiles_fubb.py --competition-id 48785 --descargar-fotos

Requisitos:
  pip install requests beautifulsoup4
  (Opcional si algun bloque se renderiza por JS: pip install playwright && playwright install chromium)
"""

import argparse
import csv
import os
import re
import time
import unicodedata
from urllib.parse import urljoin, urlparse, parse_qs

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://www.fubb.org.uy"
DEFAULT_COMP_ID = "48785"
OUT_DIR = "salida_fubb"
FOTOS_DIR = os.path.join(OUT_DIR, "fotos_jugadores")
OUT_CSV = os.path.join(OUT_DIR, "perfiles_jugadores_fubb.csv")

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/128.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "es-UY,es;q=0.9,en;q=0.8",
}

CSV_FIELDS = [
    "ID_Jugador_FUBB",
    "Competition_ID",
    "Nombre",
    "Equipo",
    "Camiseta",
    "Posicion",
    "Fecha_Nacimiento",
    "Nacionalidad",
    "Altura",
    "URL_Foto",
    "Foto_Local",
    "URL_Perfil",
]


def slugify(text: str) -> str:
    norm = unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode("ascii")
    norm = re.sub(r"[^a-zA-Z0-9]+", "_", norm.lower()).strip("_")
    return norm or "jugador"


def fetch_html(url: str, session: requests.Session, use_playwright: bool = False) -> str:
    if not use_playwright:
        resp = session.get(url, headers=HEADERS, timeout=25)
        resp.raise_for_status()
        return resp.text

    from playwright.sync_api import sync_playwright

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(user_agent=HEADERS["User-Agent"])
        page.goto(url, wait_until="networkidle", timeout=45000)
        html = page.content()
        browser.close()
        return html


def extract_player_links(html: str, comp_id: str) -> set[str]:
    soup = BeautifulSoup(html, "html.parser")
    links: set[str] = set()
    for a in soup.find_all("a", href=True):
        href = a["href"]
        if "/jugador/" in href:
            full = urljoin(BASE_URL, href)
            m = re.search(r"/jugador/(\d+)", full)
            if m:
                links.add(f"{BASE_URL}/jugador/{m.group(1)}?competitionId={comp_id}")
    # Respaldo: buscar IDs de /jugador/XXXX o "personId":XXXX en scripts inline/JSON
    for pid in re.findall(r"/jugador/(\d{5,9})", html):
        links.add(f"{BASE_URL}/jugador/{pid}?competitionId={comp_id}")
    for pid in re.findall(r'"personId"\s*:\s*"?(\d{5,9})"?', html):
        links.add(f"{BASE_URL}/jugador/{pid}?competitionId={comp_id}")
    return links


def extract_club_links(html: str, comp_id: str) -> set[str]:
    soup = BeautifulSoup(html, "html.parser")
    links: set[str] = set()
    for a in soup.find_all("a", href=True):
        href = a["href"]
        if any(seg in href for seg in ("/equipo/", "/club/", "/equipos/")):
            full = urljoin(BASE_URL, href)
            if "competitionId=" not in full:
                sep = "&" if "?" in full else "?"
                full = f"{full}{sep}competitionId={comp_id}"
            links.add(full)
    return links


def extract_bio_field(soup: BeautifulSoup, labels: tuple[str, ...]) -> str:
    # 1) Search label/value pairs in common HTML structures
    for label in labels:
        pat = re.compile(rf"^\s*{re.escape(label)}\s*:?\s*$", re.I)
        el = soup.find(string=pat)
        if not el:
            continue
        parent = el.parent
        if parent:
            nxt = parent.find_next_sibling()
            if nxt:
                val = nxt.get_text(" ", strip=True)
                if val:
                    return val
            gp = parent.parent
            if gp:
                txt = gp.get_text(" | ", strip=True)
                parts = [p.strip() for p in txt.split("|") if p.strip()]
                for i, part in enumerate(parts):
                    if pat.match(part) and i + 1 < len(parts):
                        return parts[i + 1]

    # 2) Fallback: inline regex over visible text
    full_text = "\n".join(line.strip() for line in soup.get_text("\n").splitlines() if line.strip())
    for label in labels:
        m = re.search(rf"{re.escape(label)}\s*:?\s*\n([^\n]+)", full_text, re.I)
        if m:
            return m.group(1).strip()
    return ""


def parse_player_page(html: str, url: str, comp_id: str) -> dict:
    soup = BeautifulSoup(html, "html.parser")

    m_id = re.search(r"/jugador/(\d+)", url)
    player_id = m_id.group(1) if m_id else ""

    # Photo URL: priority img.player-face -> images.statsengine.playbyplay.api.geniussports.com
    photo_url = ""
    img_face = soup.select_one("img.player-face")
    if img_face and img_face.get("src"):
        photo_url = urljoin(BASE_URL, img_face["src"].strip())
    else:
        for img in soup.find_all("img", src=True):
            src = img["src"].strip()
            if "images.statsengine.playbyplay.api.geniussports.com" in src:
                photo_url = urljoin(BASE_URL, src)
                break

    # Name (h1 or page title)
    nombre = ""
    h1 = soup.find("h1")
    if h1:
        nombre = h1.get_text(" ", strip=True)
    if not nombre and soup.title:
        nombre = soup.title.get_text(" ", strip=True).split("–")[0].split("-")[0].strip()

    # Camiseta & Posicion (e.g. "#0 Delantero" or "#0Delantero")
    camiseta = ""
    posicion = ""
    header_text = soup.get_text(" ", strip=True)
    m_num_pos = re.search(r"#\s*(\d{1,2})\s*([A-Za-zÁÉÍÓÚáéíóúÑñ\s/\-]{3,25})", header_text)
    if m_num_pos:
        camiseta = m_num_pos.group(1).strip()
        cand_pos = m_num_pos.group(2).strip()
        # Stop before player's name if concatenated
        if nombre and nombre.split()[0] in cand_pos:
            cand_pos = cand_pos.split(nombre.split()[0])[0].strip()
        posicion = cand_pos

    # Equipo (try link or heading near player)
    equipo = ""
    for a in soup.find_all("a", href=True):
        if "/equipo/" in a["href"] or "/club/" in a["href"]:
            t = a.get_text(" ", strip=True)
            if 2 <= len(t) <= 30 and t.isupper():
                equipo = t
                break

    # Bio fields
    fecha_nac = extract_bio_field(soup, ("Fecha de Nacimiento", "Fecha de nacimiento", "Nacimiento"))
    nacionalidad = extract_bio_field(soup, ("Nacionalidad", "Nationality"))
    altura = extract_bio_field(soup, ("Altura", "Height"))

    return {
        "ID_Jugador_FUBB": player_id,
        "Competition_ID": comp_id,
        "Nombre": nombre,
        "Equipo": equipo,
        "Camiseta": camiseta,
        "Posicion": posicion,
        "Fecha_Nacimiento": fecha_nac,
        "Nacionalidad": nacionalidad,
        "Altura": altura,
        "URL_Foto": photo_url,
        "Foto_Local": "",
        "URL_Perfil": url,
    }


def download_photo(photo_url: str, equipo: str, nombre: str, player_id: str, session: requests.Session) -> str:
    if not photo_url:
        return ""
    os.makedirs(FOTOS_DIR, exist_ok=True)
    ext = os.path.splitext(urlparse(photo_url).path)[1] or ".png"
    if len(ext) > 5 or not ext.startswith("."):
        ext = ".png"
    fname = f"{slugify(equipo or 'lub')}_{slugify(nombre)}_{player_id}{ext}"
    fpath = os.path.join(FOTOS_DIR, fname)
    if os.path.exists(fpath) and os.path.getsize(fpath) > 0:
        return fpath

    resp = session.get(photo_url, headers=HEADERS, timeout=20)
    resp.raise_for_status()
    with open(fpath, "wb") as f:
        f.write(resp.content)
    return fpath


def match_seed_urls(partidos_csv: str = "salida_fubb/partidos.csv") -> list[str]:
    """Elige el partido mas reciente de cada club para cubrir los 12 planteles sin adivinar URLs."""
    if not os.path.exists(partidos_csv):
        return []
    team_to_url: dict[str, str] = {}
    with open(partidos_csv, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            pid = str(r.get("ID_Partido", "")).strip()
            if not pid:
                continue
            url = f"{BASE_URL}/partido/{pid}"
            for col in ("Local", "Visitante"):
                eq = str(r.get(col, "")).strip()
                if eq:
                    team_to_url[eq] = url
    return sorted(set(team_to_url.values()))


def discover_all_player_urls(comp_id: str, session: requests.Session, use_playwright: bool, seed_player_id: str | None) -> list[str]:
    urls: set[str] = set()
    seed_pages = [
        f"{BASE_URL}/?competitionId={comp_id}",
        f"{BASE_URL}/posiciones?competitionId={comp_id}",
    ]
    if seed_player_id:
        seed_pages.insert(0, f"{BASE_URL}/jugador/{seed_player_id}?competitionId={comp_id}")
    seed_pages.extend(match_seed_urls())

    club_pages: set[str] = set()
    for page_url in seed_pages:
        try:
            html = fetch_html(page_url, session, use_playwright=use_playwright)
            urls.update(extract_player_links(html, comp_id))
            club_pages.update(extract_club_links(html, comp_id))
            time.sleep(0.3)
        except Exception as e:
            print(f"[WARN] No se pudo leer {page_url}: {e}")

    for c_url in sorted(club_pages):
        try:
            html = fetch_html(c_url, session, use_playwright=use_playwright)
            urls.update(extract_player_links(html, comp_id))
            time.sleep(0.25)
        except Exception as e:
            print(f"[WARN] No se pudo leer club {c_url}: {e}")

    return sorted(urls)


def main():
    parser = argparse.ArgumentParser(description="Descarga bio y fotos oficiales de jugadores desde fubb.org.uy")
    parser.add_argument("--competition-id", default=DEFAULT_COMP_ID, help="ID de competicion FUBB (default: 48785)")
    parser.add_argument("--jugador-id", help="Probar solo con un ID de jugador especifico (ej: 2830800)")
    parser.add_argument("--descargar-fotos", action="store_true", help="Descargar PNGs a salida_fubb/fotos_jugadores/")
    parser.add_argument("--playwright", action="store_true", help="Usar Playwright Chromium si el HTML necesita JS")
    parser.add_argument("--delay", type=float, default=0.35, help="Pausa en segundos entre requests (default: 0.35)")
    args = parser.parse_args()

    os.makedirs(OUT_DIR, exist_ok=True)
    session = requests.Session()

    if args.jugador_id:
        player_urls = [f"{BASE_URL}/jugador/{args.jugador_id}?competitionId={args.competition_id}"]
    else:
        print(f"[INFO] Buscando jugadores de la competicion {args.competition_id}...")
        player_urls = discover_all_player_urls(
            args.competition_id, session, use_playwright=args.playwright, seed_player_id="2830800"
        )
        if len(player_urls) <= 1 and not args.playwright:
            print("[INFO] requests encontro <=1 perfil (el listado de FUBB se renderiza por JS).")
            try:
                import playwright  # noqa: F401
                print("[INFO] Reintentando automaticamente con Playwright Chromium...")
                player_urls = discover_all_player_urls(
                    args.competition_id, session, use_playwright=True, seed_player_id="2830800"
                )
                args.playwright = True
            except ImportError:
                print("[WARN] Instala Playwright para obtener todos los equipos:")
                print("       pip install playwright && playwright install chromium")
                print("       python 07_descargar_perfiles_fubb.py --descargar-fotos --playwright")

    print(f"[INFO] Total perfiles a procesar: {len(player_urls)}")
    rows: list[dict] = []

    for i, url in enumerate(player_urls, 1):
        try:
            html = fetch_html(url, session, use_playwright=args.playwright)
            row = parse_player_page(html, url, args.competition_id)
            if args.descargar_fotos and row["URL_Foto"]:
                try:
                    row["Foto_Local"] = download_photo(
                        row["URL_Foto"], row["Equipo"], row["Nombre"], row["ID_Jugador_FUBB"], session
                    )
                except Exception as fe:
                    print(f"[WARN] Foto fallida para {row['Nombre']}: {fe}")
            rows.append(row)
            print(
                f"[{i}/{len(player_urls)}] {row['Nombre']} | {row['Equipo']} | "
                f"Nac: {row['Fecha_Nacimiento']} | {row['Nacionalidad']} | {row['Altura']} | "
                f"Foto: {'OK' if row['URL_Foto'] else 'NO'}"
            )
            if i < len(player_urls):
                time.sleep(args.delay)
        except Exception as e:
            print(f"[ERR] {url}: {e}")

    with open(OUT_CSV, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=CSV_FIELDS)
        writer.writeheader()
        writer.writerows(rows)

    print(f"\n[OK] Guardados {len(rows)} perfiles en {OUT_CSV}")
    if args.descargar_fotos:
        print(f"[OK] Fotos descargadas en {FOTOS_DIR}/")


if __name__ == "__main__":
    main()