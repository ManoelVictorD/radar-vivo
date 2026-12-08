/**
 * Tipos do radar-vivo — a torre de controle de operações em tempo real.
 *
 * Tudo aqui é dado SIMULADO de uma operação logística fictícia
 * ("Vetor Logística", empresa que não existe). Nenhum número vem de
 * empresa real, nenhum dado pessoal é usado.
 */

export type RegionId =
  | 'sp'
  | 'rj'
  | 'bh'
  | 'curitiba'
  | 'poa'
  | 'salvador'
  | 'recife'
  | 'manaus';

export interface Region {
  id: RegionId;
  /** Nome de exibição (pt-BR). */
  name: string;
  /** Cidade-polo do centro de distribuição. */
  hub: string;
  lat: number;
  lon: number;
  /** Peso do volume da operação (soma 1 entre as regiões). */
  weight: number;
}

export type EventType =
  | 'pedido'
  | 'entrega'
  | 'atraso'
  | 'falha'
  | 'alerta'
  | 'recuperacao';

export type EventSeverity = 'info' | 'atencao' | 'critico';

export interface OpEvent {
  id: string;
  /** Relógio da simulação, em segundos desde o início. */
  simSecond: number;
  /** Carimbo legível (HH:MM:SS) do relógio da simulação. */
  clock: string;
  regionId: RegionId;
  type: EventType;
  severity: EventSeverity;
  message: string;
}

export type KpiId =
  | 'pedidosMin'
  | 'sla'
  | 'tempoMedio'
  | 'falhas'
  | 'receitaHora';

export interface KpiDefinition {
  id: KpiId;
  label: string;
  unit: string;
  /** Menor valor plausível (piso do passeio aleatório). */
  min: number;
  /** Maior valor plausível (teto do passeio aleatório). */
  max: number;
  /** Valor típico (linha de base do dia). */
  baseline: number;
  /** Quanto menor, melhor (ex.: tempo médio, falhas). */
  lowerIsBetter: boolean;
  decimals: number;
}

export interface KpiState {
  def: KpiDefinition;
  value: number;
  /** Últimos N valores (sparkline), do mais antigo ao mais recente. */
  history: number[];
  /** Variação vs. o valor de 10 ticks atrás, em %. */
  deltaPct: number;
}

export type AnomalyLevel = 'moderada' | 'alta' | 'critica';

export interface Anomaly {
  id: string;
  kpiId: KpiId;
  dimension: string;
  /** Pontuação de risco 0–100 (maior = mais anômalo). */
  score: number;
  level: AnomalyLevel;
  regionId: RegionId;
  /** z-score que originou a anomalia. */
  zScore: number;
  simSecond: number;
  clock: string;
  detail: string;
}

/** Eixos do radar de anomalias (0–100, maior = mais risco). */
export type RadarDimension =
  | 'Volume'
  | 'SLA'
  | 'Latência'
  | 'Falhas'
  | 'Capacidade'
  | 'Custo';

export interface RadarScores {
  current: Record<RadarDimension, number>;
  baseline: Record<RadarDimension, number>;
}

/** Atividade por região (0–1), usada pelo globo 3D. */
export type RegionActivity = Record<RegionId, number>;

export interface SimState {
  seed: number;
  /** Segundos de simulação desde o início. */
  simSecond: number;
  /** Contador de ticks (1 tick = 2 s de simulação em 1x). */
  tick: number;
  kpis: Record<KpiId, KpiState>;
  /** Eventos mais recentes primeiro, no máximo MAX_EVENTS. */
  events: OpEvent[];
  /** Anomalias ativas (ainda não resolvidas). */
  anomalies: Anomaly[];
  /** Total de anomalias já detectadas nesta sessão. */
  anomaliesTotal: number;
  activity: RegionActivity;
  /** Último incidente "estrutural" (pico, sobrecarga...) ou null. */
  incident: { kind: string; regionId: RegionId; untilTick: number } | null;
}

export const TICK_SECONDS = 2;
export const MAX_EVENTS = 120;
export const MAX_HISTORY = 60;
export const MAX_ANOMALIES = 8;
