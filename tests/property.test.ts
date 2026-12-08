/**
 * Testes de propriedade (fast-check) — radar-vivo.
 *
 * Propriedades das funções puras de src/lib: rng, format, anomaly,
 * simulation e filters. Cada propriedade roda com semente fixa
 * (reprodutível no CI e em qualquer máquina) e 200 execuções.
 * Nada aqui depende de rede, DOM ou estado global.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  Z_MAX,
  Z_THRESHOLD,
  detectAnomaly,
  mean,
  radarScores,
  scoreToLevel,
  stdDev,
  zScore,
  zToScore,
} from '../src/lib/anomaly';
import {
  parseRegionFilter,
  parseSpeed,
  parseTypeFilter,
  SPEEDS,
} from '../src/lib/filters';
import {
  clamp,
  formatBRL,
  formatClock,
  formatDeltaPct,
  formatNumber,
  sanitizeText,
} from '../src/lib/format';
import { REGIONS, KPI_DEFINITIONS } from '../src/lib/regions';
import {
  createRng,
  gaussian,
  intRange,
  pick,
  range,
} from '../src/lib/rng';
import {
  createInitialState,
  maxRegionActivity,
  tick,
  totalRegionWeight,
} from '../src/lib/simulation';
import type { KpiId, RegionId } from '../src/lib/types';
import { MAX_ANOMALIES, MAX_EVENTS, MAX_HISTORY } from '../src/lib/types';

const SEED = 20261208;
const RUNS = 200;

const finiteDouble = (min: number, max: number) =>
  fc.double({ min, max, noNaN: true, noDefaultInfinity: true });

describe('rng — propriedades', () => {
  it('createRng sempre devolve valores em [0, 1)', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const rng = createRng(seed);
        for (let i = 0; i < 50; i++) {
          const v = rng();
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThan(1);
        }
      }),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('mesma semente gera a mesma sequência (determinismo)', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const a = createRng(seed);
        const b = createRng(seed);
        for (let i = 0; i < 20; i++) expect(a()).toBe(b());
      }),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('range fica em [min, max) e intRange em [min, max]', () => {
    fc.assert(
      fc.property(
        fc.integer(),
        finiteDouble(-1000, 1000),
        finiteDouble(0, 1000),
        (seed, min, span) => {
          const rng = createRng(seed);
          const max = min + Math.abs(span) + 1;
          const v = range(rng, min, max);
          expect(v).toBeGreaterThanOrEqual(min);
          expect(v).toBeLessThan(max);
          const iv = intRange(rng, Math.floor(min), Math.floor(max));
          expect(iv).toBeGreaterThanOrEqual(Math.floor(min));
          expect(iv).toBeLessThanOrEqual(Math.floor(max));
          expect(Number.isInteger(iv)).toBe(true);
        },
      ),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('pick devolve elemento da lista (ou undefined se vazia)', () => {
    fc.assert(
      fc.property(
        fc.integer(),
        fc.array(fc.integer(), { minLength: 0, maxLength: 10 }),
        (seed, list) => {
          const rng = createRng(seed);
          const v = pick(rng, list);
          if (list.length === 0) expect(v).toBeUndefined();
          else expect(list).toContain(v);
        },
      ),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('gaussian fica em [-1, 1]', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const rng = createRng(seed);
        for (let i = 0; i < 20; i++) {
          const v = gaussian(rng);
          expect(v).toBeGreaterThanOrEqual(-1);
          expect(v).toBeLessThanOrEqual(1);
        }
      }),
      { seed: SEED, numRuns: RUNS },
    );
  });
});

describe('format — propriedades', () => {
  it('clamp nunca sai de [min, max]; NaN vira fallback; é idempotente', () => {
    fc.assert(
      fc.property(
        finiteDouble(-1e6, 1e6),
        finiteDouble(-100, 100),
        finiteDouble(0, 100),
        (value, min, span) => {
          const max = min + Math.abs(span) + 1;
          const out = clamp(value, min, max);
          expect(out).toBeGreaterThanOrEqual(min);
          expect(out).toBeLessThanOrEqual(max);
          expect(clamp(out, min, max)).toBe(out);
          expect(clamp(Number.NaN, min, max, 42)).toBe(42);
        },
      ),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('formatBRL: finito vira "R$ …"; não-finito vira "R$ —"', () => {
    fc.assert(
      fc.property(finiteDouble(-1e9, 1e9), (value) => {
        const out = formatBRL(value);
        // Negativo formata como "-R$ …" (sinal antes do símbolo, pt-BR).
        expect(out.replace(/^-/, '').startsWith('R$')).toBe(true);
        expect(out).not.toContain('NaN');
        expect(out).not.toContain('Infinity');
        // -0 nunca ganha sinal: arredonda para "R$ 0", não "-R$ 0".
        if (Math.round(value) === 0) expect(out).toBe('R$ 0');
      }),
      { seed: SEED, numRuns: RUNS },
    );
    expect(formatBRL(Number.NaN)).toBe('R$ —');
    expect(formatBRL(Infinity)).toBe('R$ —');
  });

  it('formatNumber / formatDeltaPct: não-finito vira "—"; finito nunca vira "—"', () => {
    fc.assert(
      fc.property(finiteDouble(-1e6, 1e6), (value) => {
        expect(formatNumber(value)).not.toBe('—');
        expect(formatDeltaPct(value)).not.toBe('—');
      }),
      { seed: SEED, numRuns: RUNS },
    );
    expect(formatNumber(Number.NaN)).toBe('—');
    expect(formatDeltaPct(Number.NaN)).toBe('—');
  });

  it('formatClock sempre devolve HH:MM:SS válido', () => {
    fc.assert(
      fc.property(finiteDouble(0, 1e6), (seconds) => {
        const out = formatClock(seconds);
        expect(out).toMatch(/^\d{2}:\d{2}:\d{2}$/);
        const [h, m, s] = out.split(':').map(Number);
        expect(h).toBeGreaterThanOrEqual(0);
        expect(h).toBeLessThan(24);
        expect(m).toBeLessThan(60);
        expect(s).toBeLessThan(60);
      }),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('sanitizeText nunca deixa < > " \' & nem controle; respeita o teto; é idempotente', () => {
    fc.assert(
      fc.property(fc.string(), fc.integer({ min: 1, max: 200 }), (text, max) => {
        const out = sanitizeText(text, max);
        expect(out).not.toMatch(/[<>"'&]/);
        expect([...out].every((ch) => {
          const code = ch.charCodeAt(0);
          return code >= 0x20 && code !== 0x7f;
        })).toBe(true);
        expect(out.length).toBeLessThanOrEqual(max);
        expect(sanitizeText(out, max)).toBe(out);
      }),
      { seed: SEED, numRuns: RUNS },
    );
  });
});

describe('anomaly — propriedades', () => {
  it('stdDev nunca é negativo; série constante tem desvio 0', () => {
    fc.assert(
      fc.property(
        fc.array(finiteDouble(-100, 100), { minLength: 0, maxLength: 30 }),
        (values) => {
          const sd = stdDev(values, mean(values));
          expect(sd).toBeGreaterThanOrEqual(0);
          expect(Number.isFinite(sd)).toBe(true);
        },
      ),
      { seed: SEED, numRuns: RUNS },
    );
    fc.assert(
      fc.property(finiteDouble(-100, 100), (v) => {
        expect(stdDev([v, v, v, v, v], v)).toBe(0);
      }),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('zScore: null com < 8 valores ou série constante; finito quando existe', () => {
    fc.assert(
      fc.property(
        fc.array(finiteDouble(0, 100), { minLength: 0, maxLength: 7 }),
        finiteDouble(-100, 100),
        (history, current) => {
          expect(zScore(history, current)).toBeNull();
        },
      ),
      { seed: SEED, numRuns: RUNS },
    );
    fc.assert(
      fc.property(
        fc.array(finiteDouble(0, 100), { minLength: 8, maxLength: 20 }),
        finiteDouble(-100, 200),
        (history, current) => {
          const z = zScore(history, current);
          if (z !== null) expect(Number.isFinite(z)).toBe(true);
        },
      ),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('zToScore: 0 abaixo do limiar, em [0, 100], monotônico em |z|', () => {
    fc.assert(
      fc.property(finiteDouble(-20, 20), (z) => {
        const score = zToScore(z);
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
        if (Math.abs(z) < Z_THRESHOLD) expect(score).toBe(0);
        if (Math.abs(z) >= Z_MAX) expect(score).toBe(100);
      }),
      { seed: SEED, numRuns: RUNS },
    );
    expect(zToScore(3)).toBeLessThanOrEqual(zToScore(4));
    expect(zToScore(4)).toBeLessThanOrEqual(zToScore(5));
  });

  it('scoreToLevel respeita os limiares 60/80', () => {
    fc.assert(
      fc.property(finiteDouble(0, 100), (score) => {
        const level = scoreToLevel(score);
        if (score >= 80) expect(level).toBe('critica');
        else if (score >= 60) expect(level).toBe('alta');
        else expect(level).toBe('moderada');
      }),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('detectAnomaly: sem anomalia abaixo do limiar; com anomalia, score 0–100 e nível coerente', () => {
    const kpiIds = KPI_DEFINITIONS.map((d) => d.id) as KpiId[];
    fc.assert(
      fc.property(
        fc.constantFrom(...kpiIds),
        fc.array(finiteDouble(40, 44), { minLength: 8, maxLength: 20 }),
        finiteDouble(-50, 150),
        fc.constantFrom(...(REGIONS.map((r) => r.id) as RegionId[])),
        (kpiId, history, current, regionId) => {
          const found = detectAnomaly({
            kpiId,
            history,
            current,
            regionId,
            simSecond: 0,
            clock: '00:00:00',
            id: 'an-test',
          });
          if (found) {
            expect(found.score).toBeGreaterThanOrEqual(0);
            expect(found.score).toBeLessThanOrEqual(100);
            expect(Math.abs(found.zScore)).toBeGreaterThanOrEqual(Z_THRESHOLD - 0.05);
            expect(found.level).toBe(scoreToLevel(found.score));
          }
        },
      ),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('radarScores: todo eixo em [0, 100] inteiro, mesmo com entradas extremas', () => {
    fc.assert(
      fc.property(
        finiteDouble(-1e6, 1e6),
        finiteDouble(-1e6, 1e6),
        finiteDouble(-1e6, 1e6),
        finiteDouble(-1e6, 1e6),
        finiteDouble(-1e6, 1e6),
        finiteDouble(-1e6, 1e6),
        (pedidosMin, sla, tempoMedio, falhas, receitaHora, maxRegionActivity) => {
          const scores = radarScores({
            pedidosMin,
            sla,
            tempoMedio,
            falhas,
            receitaHora,
            maxRegionActivity,
          });
          for (const v of Object.values(scores.current)) {
            expect(Number.isInteger(v)).toBe(true);
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThanOrEqual(100);
          }
        },
      ),
      { seed: SEED, numRuns: RUNS },
    );
  });
});

describe('simulation — propriedades', () => {
  it('totalRegionWeight é 1 (invariante de dados)', () => {
    expect(totalRegionWeight()).toBeCloseTo(1, 10);
  });

  it('createInitialState: KPIs dentro de [min, max], histórico com 12 valores, atividade em [0, 1]', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const state = createInitialState(seed);
        for (const def of KPI_DEFINITIONS) {
          const kpi = state.kpis[def.id];
          expect(kpi.value).toBeGreaterThanOrEqual(def.min);
          expect(kpi.value).toBeLessThanOrEqual(def.max);
          expect(kpi.history).toHaveLength(12);
          for (const v of kpi.history) {
            expect(v).toBeGreaterThanOrEqual(def.min);
            expect(v).toBeLessThanOrEqual(def.max);
          }
        }
        for (const v of Object.values(state.activity)) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
        expect(maxRegionActivity(state)).toBeLessThanOrEqual(1);
      }),
      { seed: SEED, numRuns: RUNS },
    );
  });

  it('tick preserva os invariantes por 50 ticks seguidos', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        let state = createInitialState(seed);
        for (let i = 0; i < 50; i++) {
          const before = JSON.stringify(state);
          const next = tick(state);
          // O estado de entrada não é mutado.
          expect(JSON.stringify(state)).toBe(before);
          expect(next.tick).toBe(state.tick + 1);
          expect(next.simSecond).toBe(next.tick * 2);
          expect(next.events.length).toBeLessThanOrEqual(MAX_EVENTS);
          expect(next.anomalies.length).toBeLessThanOrEqual(MAX_ANOMALIES);
          for (const def of KPI_DEFINITIONS) {
            const kpi = next.kpis[def.id];
            expect(kpi.value).toBeGreaterThanOrEqual(def.min);
            expect(kpi.value).toBeLessThanOrEqual(def.max);
            expect(kpi.history.length).toBeLessThanOrEqual(MAX_HISTORY);
            expect(kpi.history.every(Number.isFinite)).toBe(true);
            expect(Number.isFinite(kpi.deltaPct)).toBe(true);
          }
          for (const ev of next.events) {
            expect(ev.message).not.toMatch(/[<>"'&]/);
            expect(ev.message.length).toBeLessThanOrEqual(140);
          }
          for (const a of next.anomalies) {
            expect(a.score).toBeGreaterThanOrEqual(0);
            expect(a.score).toBeLessThanOrEqual(100);
          }
          state = next;
        }
      }),
      { seed: SEED, numRuns: 50 },
    );
  }, 30000); // pesado: 50 runs × 50 ticks com serialização por tick

  it('tick é determinístico: mesmo estado gera o mesmo próximo estado', () => {
    fc.assert(
      fc.property(fc.integer(), (seed) => {
        const a = tick(createInitialState(seed));
        const b = tick(createInitialState(seed));
        expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      }),
      { seed: SEED, numRuns: RUNS },
    );
  });
});

describe('filters — propriedades (A21: fail-closed)', () => {
  it('parseSpeed só devolve velocidade da lista permitida, para qualquer string', () => {
    fc.assert(
      fc.property(fc.string(), (raw) => {
        const out = parseSpeed(raw);
        expect(SPEEDS).toContain(out);
        expect(Number.isFinite(out)).toBe(true);
        expect(out).not.toBe(0);
      }),
      { seed: SEED, numRuns: RUNS },
    );
    for (const s of SPEEDS) expect(parseSpeed(String(s))).toBe(s);
  });

  it('parseRegionFilter só devolve região conhecida ou "todas"', () => {
    const ids = REGIONS.map((r) => r.id);
    fc.assert(
      fc.property(fc.string(), (raw) => {
        const out = parseRegionFilter(raw);
        expect(out === 'todas' || ids.includes(out as RegionId)).toBe(true);
      }),
      { seed: SEED, numRuns: RUNS },
    );
    for (const id of ids) expect(parseRegionFilter(id)).toBe(id);
    expect(parseRegionFilter('todas')).toBe('todas');
  });

  it('parseTypeFilter só devolve tipo conhecido ou "todos"', () => {
    const types = ['pedido', 'entrega', 'atraso', 'falha', 'alerta', 'recuperacao'];
    fc.assert(
      fc.property(fc.string(), (raw) => {
        const out = parseTypeFilter(raw);
        expect(out === 'todos' || types.includes(out)).toBe(true);
      }),
      { seed: SEED, numRuns: RUNS },
    );
    for (const t of types) expect(parseTypeFilter(t)).toBe(t);
    expect(parseTypeFilter('todos')).toBe('todos');
  });
});
