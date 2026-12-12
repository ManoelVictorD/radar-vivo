import { clamp } from './format';
import { KPI_BY_ID } from './regions';
import type {
  Anomaly,
  AnomalyLevel,
  KpiId,
  RadarDimension,
  RadarScores,
  RegionId,
} from './types';

/**
 * Detecção de anomalias por z-score sobre janela rolante.
 *
 * Regra: para cada KPI, compara-se o valor atual com a média e o
 * desvio-padrão dos últimos N valores. |z| >= 2,5 vira anomalia.
 * A pontuação 0–100 é |z| mapeado linearmente (2,5 → 40; 5,0 → 100).
 * Série constante (desvio 0) nunca gera anomalia — variação zero não é
 * anomalia, é estabilidade.
 */

export const Z_THRESHOLD = 2.5;
export const Z_MAX = 5.0;
export const WINDOW = 20;

export function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function stdDev(values: readonly number[], avg: number): number {
  if (values.length < 2) return 0;
  const variance =
    values.reduce((acc, v) => acc + (v - avg) * (v - avg), 0) / (values.length - 1);
  return Math.sqrt(variance);
}

/** z-score do valor atual contra a janela; null quando não calculável. */
export function zScore(history: readonly number[], current: number): number | null {
  if (!Number.isFinite(current)) return null;
  const window = history.slice(-WINDOW).filter((v) => Number.isFinite(v));
  if (window.length < 8) return null;
  const avg = mean(window);
  const sd = stdDev(window, avg);
  if (sd === 0 || !Number.isFinite(sd)) return null;
  return (current - avg) / sd;
}

/** Mapeia |z| para pontuação de risco 0–100. */
export function zToScore(z: number): number {
  const abs = Math.abs(z);
  if (abs < Z_THRESHOLD) return 0;
  return clamp(((abs - Z_THRESHOLD) / (Z_MAX - Z_THRESHOLD)) * 60 + 40, 0, 100);
}

export function scoreToLevel(score: number): AnomalyLevel {
  if (score >= 80) return 'critica';
  if (score >= 60) return 'alta';
  return 'moderada';
}

/** Texto legível da anomalia: a direção é a posição do valor contra a média. */
function anomalyDetail(kpiId: KpiId, z: number): string {
  const def = KPI_BY_ID[kpiId];
  const direction = z > 0 ? 'acima do padrão das últimas horas' : 'abaixo do padrão das últimas horas';
  return `${def.label} ${direction} (desvio ${z >= 0 ? '+' : ''}${z.toFixed(1)}σ)`;
}

export interface DetectionInput {
  kpiId: KpiId;
  history: readonly number[];
  current: number;
  regionId: RegionId;
  simSecond: number;
  clock: string;
  id: string;
}

/** Avalia um KPI e devolve a anomalia, ou null quando está no padrão. */
export function detectAnomaly(input: DetectionInput): Anomaly | null {
  const z = zScore(input.history, input.current);
  if (z === null || !Number.isFinite(z) || Math.abs(z) < Z_THRESHOLD) return null;
  const score = zToScore(z);
  return {
    id: input.id,
    kpiId: input.kpiId,
    dimension: KPI_BY_ID[input.kpiId].label,
    score: Math.round(score),
    level: scoreToLevel(score),
    regionId: input.regionId,
    zScore: Math.round(z * 10) / 10,
    simSecond: input.simSecond,
    clock: input.clock,
    detail: anomalyDetail(input.kpiId, z),
  };
}

/**
 * Pontuação do radar de anomalias (0–100 por eixo; maior = mais risco).
 *
 * Cada eixo é derivado do estado atual dos KPIs contra a linha de base
 * do dia — não de achismo: volume, SLA e latência vêm do desvio
 * normalizado; falhas, da taxa atual; capacidade, da região mais
 * pressionada; custo, do tempo médio (ciclo longo = custo maior).
 */
export function radarScores(input: {
  pedidosMin: number;
  sla: number;
  tempoMedio: number;
  falhas: number;
  receitaHora: number;
  maxRegionActivity: number;
}): RadarScores {
  const norm = (value: number, baseline: number, span: number): number =>
    clamp(((value - baseline) / span) * 50 + 50, 0, 100);

  const current: Record<RadarDimension, number> = {
    Volume: Math.round(norm(input.pedidosMin, 42, 30)),
    SLA: Math.round(100 - norm(input.sla, 94.5, 6)),
    'Latência': Math.round(norm(input.tempoMedio, 38, 18)),
    Falhas: Math.round(norm(input.falhas, 1.8, 2.4)),
    Capacidade: Math.round(clamp(input.maxRegionActivity * 100, 0, 100)),
    Custo: Math.round(norm(input.tempoMedio, 38, 24)),
  };
  const baseline: Record<RadarDimension, number> = {
    Volume: 50,
    SLA: 42,
    'Latência': 50,
    Falhas: 38,
    Capacidade: 55,
    Custo: 46,
  };
  return { current, baseline };
}
