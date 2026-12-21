export interface PartidoRow {
  ID_Partido: number;
  Fecha: string;
  Fase: string;
  Sede: string;
  Local: string;
  Cod_Local: string;
  PTS_Local: number;
  Visitante: string;
  Cod_Visitante: string;
  PTS_Visitante: number;
  DT_Local: string;
  DT_Visitante: string;
  Q1_Local: number;
  Q1_Visita: number;
  Q2_Local: number;
  Q2_Visita: number;
  Q3_Local: number;
  Q3_Visita: number;
  Q4_Local: number;
  Q4_Visita: number;
  OT_Local: number | null;
  OT_Visita: number | null;
  En_OT: number;
  Cambios_Liderazgo: number;
  Empates: number;
  Arbitro_1: string;
  Arbitro_2: string;
  Arbitro_3: string;
  URL_Partido: string;
}

export interface EquipoPartidoRow {
  ID_Partido: number;
  Fecha: string;
  Condicion: string;
  Equipo: string;
  Codigo: string;
  Rival: string;
  Gano: number;
  PTS: number;
  PTS_Rival: number;
  Dif: number;
  FGM: number;
  FGA: number;
  "TC%": number;
  "2PM": number;
  "2PA": number;
  "2P%": number;
  "3PM": number;
  "3PA": number;
  "3P%": number;
  FTM: number;
  FTA: number;
  "TL%": number;
  RO: number;
  RD: number;
  REB_Tot: number;
  REB_Equipo?: number;
  AST: number;
  TOV: number;
  ROB: number;
  TAP: number;
  FP: number;
  FR: number;
  PTS_Pintura: number;
  PTS_Tras_Perdida: number;
  PTS_2da_Oportunidad: number;
  PTS_Contraataque: number;
  PTS_Banco: number;
  Max_Ventaja: number;
  Max_Racha: number;
  Min_Ganando?: number;
  Posesiones_Est: number;
  "eFG%": number;
  "TS%": number;
  "TOV%": number;
  "ORB%": number;
  "DRB%": number;
  FTr: number;
  "3PAr": number;
  "AST%": number;
  ORtg: number;
  DRtg: number;
  NetRtg: number;
  EFF: number;
}

export interface BoxscoreJugadorRow {
  ID_Partido: number;
  Fecha: string;
  Equipo: string;
  Rival: string;
  Condicion: string;
  Jugador: string;
  Camiseta: number;
  Posicion: string;
  Titular: number;
  MIN: string;
  PTS: number;
  FGM: number;
  FGA: number;
  "TC%"?: number;
  "2PM": number;
  "2PA": number;
  "2P%"?: number;
  "3PM": number;
  "3PA": number;
  "3P%"?: number;
  FTM: number;
  FTA: number;
  "TL%"?: number;
  RO: number;
  RD: number;
  REB: number;
  AST: number;
  TOV: number;
  ROB: number;
  TAP: number;
  TAP_Rec?: number;
  FP: number;
  FR: number;
  PTS_Pintura?: number;
  PTS_2da_Op?: number;
  PTS_Contraataque?: number;
  PlusMinus: number;
  EFF: number;
  "eFG%": number;
  "TS%": number;
}

export interface PerfilJugadorFubbRow {
  ID_Jugador_FUBB: string;
  Competition_ID: string;
  Nombre: string;
  Equipo: string;
  Camiseta: string;
  Posicion: string;
  Fecha_Nacimiento: string;
  Nacionalidad: string;
  Altura: string;
  URL_Foto: string;
  Foto_Local: string;
  URL_Perfil: string;
}

export interface DistributionStats {
  mean: number;
  med: number;
  min: number;
  max: number;
  p10: number;
  p25: number;
  p75: number;
  p90: number;
}

export interface PrecomputedSimulationJson {
  meta: {
    partidoId: string;
    fecha: string;
    modo: "future" | "backtest";
    partidosEntrenamiento: number;
    simulaciones: number;
    semilla: number;
    localia: number;
    local: string;
    visitante: string;
    ligaOrtgPre: number;
  };
  preGame: {
    local: Record<string, number>;
    visitante: Record<string, number>;
  };
  summary: {
    localWins: number;
    visitaWins: number;
    localWinPct: number;
    visitaWinPct: number;
    otCount: number;
    closeCount: number;
    blowoutCount: number;
    localPts: DistributionStats;
    visitaPts: DistributionStats;
    total: DistributionStats;
    marginLocVis: DistributionStats;
    pace: DistributionStats;
    localQAvg: number[];
    visitaQAvg: number[];
  };
  players: Record<
    string,
    {
      pts: DistributionStats;
      reb: DistributionStats;
      ast: DistributionStats;
      m3: DistributionStats;
      tov: DistributionStats;
      eff: DistributionStats;
    }
  >;
  realEvaluation: {
    realLocalPts: number;
    realVisitaPts: number;
    realMargin: number;
    realTotal: number;
    acertoGanador: boolean;
    errorLocal: number;
    errorVisita: number;
    errorMargen: number;
    errorTotal: number;
  } | null;
  games: Array<Record<string, number>>;
}

export interface QuintetoRow {
  Equipo: string;
  Quinteto: string;
  MIN: number;
  PTS_Favor: number;
  PTS_Contra: number;
  PlusMinus: number;
  ORtg: number;
  DRtg: number;
  NetRtg: number;
  "DRB%": number;
  MIN_Clutch: number;
  PM_Clutch: number;
}

export interface ConexionAsistenciaRow {
  Equipo: string;
  Asistente: string;
  Anotador: string;
  Asistencias: number;
  "2PT": number;
  "3PT": number;
}

export interface TendenciaPbpEquipoRow {
  Equipo: string;
  ATO_Posesiones: number;
  ATO_Puntos: number;
  ATO_PPP: number;
  TOV_Totales: number;
  TOV_Pelota_Viva: number;
  "TOV_Viva%": number;
  Clutch_MIN: number;
  Clutch_PM: number;
  "2P_Asist%": number;
  "3P_Asist%": number;
}

export interface TiroAsistidoJugadorRow {
  Equipo: string;
  Jugador: string;
  "2P_Conv": number;
  "2P_Asist": number;
  "2P_Asist%": number;
  "3P_Conv": number;
  "3P_Asist": number;
  "3P_Asist%": number;
  Tiros_GT_Excluidos: number;
}

export interface ShotChartZonaRow {
  ID_Partido: number;
  Fecha: string;
  Equipo: string;
  Jugador: string;
  Camiseta: number;
  Periodo: number;
  Tipo: string;
  Subtipo: string;
  Anotado: number;
  X: number;
  Y: number;
  ActionNumber: number;
  Jugador_Completo: string;
  Zona: string;
  Dist_M: number;
  Puntos_Tiro: number;
}

export interface ZonaLigaBenchmarkRow {
  Zona: string;
  Intentos: number;
  Convertidos: number;
  Puntos: number;
  "Frec_Liga%": number;
  "FG_Liga%": number;
  PPS_Liga: number;
}

export interface ZonaEquipoRow {
  Equipo: string;
  Zona: string;
  Intentos: number;
  Convertidos: number;
  Puntos: number;
  Tot_Equipo: number;
  "Frec_Liga%": number;
  "FG_Liga%": number;
  PPS_Liga: number;
  "Frec%": number;
  "FG%": number;
  PPS: number;
  "Dif_FG%_vs_LUB": number;
}

export interface ZonaJugadorRow {
  Equipo: string;
  Jugador: string;
  Zona: string;
  Intentos: number;
  Convertidos: number;
  Puntos: number;
  Tot_Jugador: number;
  "Frec_Liga%": number;
  "FG_Liga%": number;
  PPS_Liga: number;
  "Frec%": number;
  "FG%": number;
  PPS: number;
  "Dif_FG%_vs_LUB": number;
}

export interface TeamSummary {
  equipo: string;
  slug: string;
  codigo: string;
  pj: number;
  pg: number;
  pp: number;
  ptsDeportivos: number;
  sancion: number;
  ptsTabla: number;
  dif: number;
  ptsF: number;
  ptsC: number;
  pace: number;
  ortg: number;
  drtg: number;
  netRtg: number;
  efg: number;
  tov: number;
  orb: number;
  drb: number;
  ftr: number;
  p3ar: number;
  ast: number;
  atoPpp: number;
  atoPos: number;
  atoPts: number;
  tovVivaPct: number;
  clutchMin: number;
  clutchPm: number;
  rkOrtg: number;
  rkDrtg: number;
  rkNet: number;
  rkEfg: number;
  rkTov: number;
  rkOrb: number;
  rkDrb: number;
  rkFtr: number;
}
