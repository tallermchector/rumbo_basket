import { slugify } from "./utils";

const TEAM_LOGO_BY_SLUG: Record<string, string> = {
  aguada: "/logos_equipos/logo_aguada.png",
  atenas: "/logos_equipos/logo_atenas.webp",
  bigua: "/logos_equipos/logo_bigua.png",
  d_sporting: "/logos_equipos/logo_defensor_sporting.png",
  defensor_sporting: "/logos_equipos/logo_defensor_sporting.png",
  goes: "/logos_equipos/logo_goes.svg",
  hebraica: "/logos_equipos/logo_hebraica.png",
  hebraica_y_macabi: "/logos_equipos/logo_hebraica.png",
  larranaga: "/logos_equipos/logo_larranaga.svg",
  malvin: "/logos_equipos/logo_malvin.png",
  nacional: "/logos_equipos/logo_nacional.png",
  penarol: "/logos_equipos/logo_penarol.svg",
  union_atletica: "/logos_equipos/logo_ua.png",
  u_atletica: "/logos_equipos/logo_ua.png",
  ua: "/logos_equipos/logo_ua.png",
  urunday: "/logos_equipos/logo_urunday.png",
  urunday_universitario: "/logos_equipos/logo_urunday.png",
};

/**
 * Resuelve la ruta pública del escudo oficial de un club LUB desde
 * `public/logos_equipos/` a partir de su nombre o slug.
 */
export function getTeamLogoUrl(teamNameOrSlug: string): string | null {
  const key = slugify(teamNameOrSlug);
  return TEAM_LOGO_BY_SLUG[key] ?? null;
}
