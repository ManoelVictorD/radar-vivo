import { detectAnomaly } from './anomaly';
import { clamp, formatClock, sanitizeText } from './format';
import { KPI_DEFINITIONS, REGIONS, regionName } from './regions';
import { createRng, gaussian, intRange, pick, type Rng } from './rng';
import type {
  EventSeverity,
  EventType,
  KpiId,
  KpiState,
  OpEvent,
  RegionId,
  SimState,
} from './types';
import { MAX_ANOMALIES, MAX_EVENTS, MAX_HISTORY, TICK_SECONDS } from './types';

/**
 * Motor de simulação da operação fictícia "Vetor Logística".
 *
 * Modelo: cada KPI faz um passeio aleatório com reversão à média
 * (o valor tende a voltar para a linha de base), modulado por um ciclo
 * diário suave (seno) e por incidentes estruturais temporários
 * (pico de demanda, CD sobrecarregado, rota congestionada, falha de
 * sistema). A cada tick, eventos são gerados a partir do estado —
 * o stream é consequência da operação, não ruído solto.
 *
 * Funções puras: `tick` recebe o estado e devolve um estado novo.
 * O RNG é criado por tick a partir de (seed, tick) para que o teste
 * possa reproduzir qualquer instante.
 */

const EVENT_TEMPLATES: Record<EventType, readonly string[]> = {
  pedido: [
    'Novo pedido #{id} registrado em {region}',
    'Pedido #{id} confirmado — {region}',
    'Lote de pedidos recebido em {region}',
  ],
  entrega: [
    'Entrega #{id} concluída em {region}',
    'Pedido #{id} entregue no prazo em {region}',
    'Rota finalizada — {region}',
  ],
  atraso: [
    'Atraso na rota de {region} — pedido #{id}',
    'Entrega #{id} fora da janela em {region}',
    'Congestionamento na rota de {region}',
  ],
  falha: [
    'Falha na leitura do pedido #{id} em {region}',
    'Tentativa de entrega sem sucesso em {region}',
    'Divergência de endereço — pedido #{id} ({region})',
  ],
  alerta: [
    'Volume acima do esperado em {region}',
    'CD de {region} operando perto do limite',
    'SLA de {region} em queda — acompanhar',
  ],
  recuperacao: [
    'SLA de {region} voltou ao padrão',
    'Rota de {region} normalizada',
    'Fila do CD de {region} zerada',
  ],
};

export function createInitialState(seed: number): SimState {
  // O histórico inicial nasce com variação realista (±5% da amplitude)
  // em torno da linha de base — sem isso, os 12 valores idênticos
  // deixariam o desvio-padrão perto de zero e qualquer tick geraria
  // um z-score explosivo (falso "crítico" nos primeiros segundos).
  const seedRng = createRng(seed + 777);
  const kpis = {} as Record<KpiId, KpiState>;
  for (const def of KPI_DEFINITIONS) {
    const span = def.max - def.min;
    const history = Array.from({ length: 12 }, (_, i) =>
      i === 11
        ? def.baseline
        : clamp(def.baseline + gaussian(seedRng) * span * 0.05, def.min, def.max, def.baseline),
    );
    kpis[def.id] = { def, value: def.baseline, history, deltaPct: 0 };
  }
  const activity = {} as Record<RegionId, number>;
  for (const r of REGIONS) activity[r.id] = 0.4 + r.weight;
  return {
    seed,
    simSecond: 0,
    tick: 0,
    kpis,
    events: [],
    anomalies: [],
    anomaliesTotal: 0,
    activity,
    incident: null,
  };
}

function renderMessage(type: EventType, regionId: RegionId, idNum: number): string {
  const templates = EVENT_TEMPLATES[type];
  const template = templates[idNum % templates.length] ?? templates[0] ?? '';
  return sanitizeText(
    template
      .replace('{id}', String(1000 + (idNum % 9000)))
      .replace('{region}', regionName(regionId)),
  );
}

function severityFor(type: EventType, rng: Rng): EventSeverity {
  if (type === 'falha') return rng() < 0.25 ? 'critico' : 'atencao';
  if (type === 'atraso') return rng() < 0.2 ? 'critico' : 'atencao';
  if (type === 'alerta') return 'atencao';
  return 'info';
}

function weightedRegion(rng: Rng): RegionId {
  const roll = rng();
  let acc = 0;
  for (const r of REGIONS) {
    acc += r.weight;
    if (roll <= acc) return r.id;
  }
  return REGIONS[0]?.id ?? 'sp';
}

function walkKpi(
  kpi: KpiState,
  rng: Rng,
  pressure: number,
  cycle: number,
): number {
  const { def } = kpi;
  // Reversão à média: 8% do caminho de volta à linha de base por tick.
  const meanReversion = (def.baseline - kpi.value) * 0.08;
  // Ciclo diário suave (±6% da amplitude) + ruído gaussiano.
  const span = def.max - def.min;
  const noise = gaussian(rng) * span * 0.03;
  const cycleEffect = Math.sin(cycle) * span * 0.02;
  // Pressão do incidente: empurra o KPI para o lado ruim.
  const pressureEffect = def.lowerIsBetter
    ? pressure * span * 0.06
    : -pressure * span * 0.06;
  const next = kpi.value + meanReversion + noise + cycleEffect + pressureEffect;
  return clamp(next, def.min, def.max, def.baseline);
}

/**
 * Avança a simulação em 1 tick (2 s em velocidade 1x).
 * Devolve um estado novo — o estado de entrada não é mutado.
 */
export function tick(prev: SimState): SimState {
  const rng: Rng = createRng(prev.seed * 100000 + prev.tick + 1);
  const nextTick = prev.tick + 1;
  const simSecond = nextTick * TICK_SECONDS;
  const clock = formatClock(simSecond);
  const cycle = (simSecond / 3600) * Math.PI * 2; // ciclo "diário" comprimido

  // --- Incidente estrutural: começa com prob. 4%/tick, dura 6–14 ticks.
  let incident = prev.incident;
  if (incident && nextTick > incident.untilTick) incident = null;
  if (!incident && rng() < 0.04) {
    const kinds = ['pico de demanda', 'CD sobrecarregado', 'rota congestionada', 'falha de sistema'] as const;
    const kind = pick(rng, kinds) ?? 'pico de demanda';
    incident = {
      kind,
      regionId: weightedRegion(rng),
      untilTick: nextTick + intRange(rng, 6, 14),
    };
  }
  const pressure = incident ? 1 : 0;

  // --- KPIs.
  const kpis = {} as Record<KpiId, KpiState>;
  for (const def of KPI_DEFINITIONS) {
    const old = prev.kpis[def.id];
    const value = walkKpi(old, rng, pressure, cycle);
    const history = [...old.history, value].slice(-MAX_HISTORY);
    const reference = history[Math.max(0, history.length - 11)] ?? def.baseline;
    const deltaPct =
      reference === 0 ? 0 : ((value - reference) / Math.abs(reference)) * 100;
    kpis[def.id] = { def, value, history, deltaPct };
  }

  // --- Atividade por região (o globo 3D lê daqui).
  const activity = { ...prev.activity };
  for (const r of REGIONS) {
    const target = clamp(0.35 + r.weight * 1.4 + gaussian(rng) * 0.12, 0.1, 1);
    activity[r.id] = clamp(activity[r.id] * 0.7 + target * 0.3, 0.1, 1);
  }
  if (incident) {
    activity[incident.regionId] = clamp(activity[incident.regionId] + 0.35, 0.1, 1);
  }

  // --- Eventos: 1–4 por tick, coerentes com o estado.
  const events: OpEvent[] = [...prev.events];
  const count = intRange(rng, 1, 4);
  for (let i = 0; i < count; i++) {
    const regionId = weightedRegion(rng);
    let type: EventType = 'pedido';
    const roll = rng();
    if (incident && regionId === incident.regionId && roll < 0.4) {
      type = incident.kind === 'falha de sistema' ? 'falha' : 'atraso';
    } else if (roll < 0.42) {
      type = 'pedido';
    } else if (roll < 0.72) {
      type = 'entrega';
    } else if (roll < 0.82) {
      type = 'atraso';
    } else if (roll < 0.9) {
      type = 'falha';
    } else if (roll < 0.96) {
      type = 'alerta';
    } else {
      type = 'recuperacao';
    }
    const idNum = intRange(rng, 0, 999999);
    events.unshift({
      id: `ev-${nextTick}-${i}`,
      simSecond,
      clock,
      regionId,
      type,
      severity: severityFor(type, rng),
      message: renderMessage(type, regionId, idNum),
    });
  }
  const trimmedEvents = events.slice(0, MAX_EVENTS);

  // --- Anomalias: z-score por KPI; expira quando o KPI volta ao padrão.
  const anomalies = [...prev.anomalies];
  let anomaliesTotal = prev.anomaliesTotal;
  for (const def of KPI_DEFINITIONS) {
    const kpi = kpis[def.id];
    const found = detectAnomaly({
      kpiId: def.id,
      history: kpi.history.slice(0, -1),
      current: kpi.value,
      regionId: incident?.regionId ?? weightedRegion(rng),
      simSecond,
      clock,
      id: `an-${nextTick}-${def.id}`,
    });
    const existing = anomalies.find((a) => a.kpiId === def.id);
    if (found && !existing) {
      anomalies.push(found);
      anomaliesTotal += 1;
    }
    if (!found && existing) {
      anomalies.splice(anomalies.indexOf(existing), 1);
    }
  }
  const trimmedAnomalies = anomalies
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_ANOMALIES);

  // --- Evento de abertura do incidente (visível no feed).
  if (incident && prev.incident !== incident) {
    trimmedEvents.unshift({
      id: `ev-${nextTick}-incidente`,
      simSecond,
      clock,
      regionId: incident.regionId,
      type: 'alerta',
      severity: 'critico',
      message: sanitizeText(
        `Incidente: ${incident.kind} em ${regionName(incident.regionId)} — operação sob pressão`,
      ),
    });
  }

  return {
    seed: prev.seed,
    simSecond,
    tick: nextTick,
    kpis,
    events: trimmedEvents.slice(0, MAX_EVENTS),
    anomalies: trimmedAnomalies,
    anomaliesTotal,
    activity,
    incident,
  };
}

/** Região com maior atividade no momento (para o radar de capacidade). */
export function maxRegionActivity(state: SimState): number {
  return Math.max(0, ...Object.values(state.activity));
}

/** Soma dos pesos das regiões — deve ser 1 (invariante de dados). */
export function totalRegionWeight(): number {
  return REGIONS.reduce((acc, r) => acc + r.weight, 0);
}
