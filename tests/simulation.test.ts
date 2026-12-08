import { describe, expect, it } from 'vitest';
import { KPI_BY_ID, KPI_DEFINITIONS, REGIONS, regionName } from '../src/lib/regions';
import { createInitialState, maxRegionActivity, tick, totalRegionWeight } from '../src/lib/simulation';
import { MAX_EVENTS, MAX_HISTORY } from '../src/lib/types';

describe('regions', () => {
  it('são 8 polos, com ids únicos', () => {
    expect(REGIONS).toHaveLength(8);
    expect(new Set(REGIONS.map((r) => r.id)).size).toBe(8);
  });

  it('coordenadas válidas (Brasil: lat -34..6, lon -74..-34)', () => {
    for (const r of REGIONS) {
      expect(r.lat).toBeGreaterThanOrEqual(-34);
      expect(r.lat).toBeLessThanOrEqual(6);
      expect(r.lon).toBeGreaterThanOrEqual(-74);
      expect(r.lon).toBeLessThanOrEqual(-34);
      expect(r.weight).toBeGreaterThan(0);
    }
  });

  it('pesos somam 1', () => {
    expect(totalRegionWeight()).toBeCloseTo(1, 6);
  });

  it('regionName resolve e não quebra com id desconhecido', () => {
    expect(regionName('sp')).toBe('São Paulo');
    expect(regionName('xx' as never)).toBe('Região desconhecida');
  });
});

describe('KPI definitions', () => {
  it('5 KPIs, baseline dentro de [min, max]', () => {
    expect(KPI_DEFINITIONS).toHaveLength(5);
    for (const def of KPI_DEFINITIONS) {
      expect(def.baseline).toBeGreaterThanOrEqual(def.min);
      expect(def.baseline).toBeLessThanOrEqual(def.max);
      expect(KPI_BY_ID[def.id]).toBe(def);
    }
  });
});

describe('createInitialState', () => {
  it('começa no tick 0, sem eventos nem anomalias', () => {
    const s = createInitialState(42);
    expect(s.tick).toBe(0);
    expect(s.simSecond).toBe(0);
    expect(s.events).toHaveLength(0);
    expect(s.anomalies).toHaveLength(0);
    expect(s.anomaliesTotal).toBe(0);
    expect(s.incident).toBeNull();
    for (const def of KPI_DEFINITIONS) {
      expect(s.kpis[def.id].value).toBe(def.baseline);
      expect(s.kpis[def.id].history).toHaveLength(12);
    }
  });

  it('histórico inicial tem variação realista (nunca plano)', () => {
    const s = createInitialState(42);
    for (const def of KPI_DEFINITIONS) {
      const h = s.kpis[def.id].history;
      expect(Math.max(...h) - Math.min(...h)).toBeGreaterThan(0);
      for (const v of h) {
        expect(v).toBeGreaterThanOrEqual(def.min);
        expect(v).toBeLessThanOrEqual(def.max);
      }
    }
  });
});

describe('tick', () => {
  it('avança o relógio em 2 s por tick e não muta o estado anterior', () => {
    const s0 = createInitialState(42);
    const s1 = tick(s0);
    expect(s1.tick).toBe(1);
    expect(s1.simSecond).toBe(2);
    expect(s0.tick).toBe(0);
    expect(s0.events).toHaveLength(0);
  });

  it('é determinístico: mesmo estado inicial, mesma sequência', () => {
    let a = createInitialState(123);
    let b = createInitialState(123);
    for (let i = 0; i < 20; i++) {
      a = tick(a);
      b = tick(b);
      expect(a).toEqual(b);
    }
  });

  it('KPIs ficam sempre dentro de [min, max]', () => {
    let s = createInitialState(99);
    for (let i = 0; i < 300; i++) {
      s = tick(s);
      for (const def of KPI_DEFINITIONS) {
        const v = s.kpis[def.id].value;
        expect(v).toBeGreaterThanOrEqual(def.min);
        expect(v).toBeLessThanOrEqual(def.max);
        expect(Number.isFinite(v)).toBe(true);
      }
    }
  });

  it('histórico é limitado a MAX_HISTORY', () => {
    let s = createInitialState(5);
    for (let i = 0; i < MAX_HISTORY + 30; i++) s = tick(s);
    for (const def of KPI_DEFINITIONS) {
      expect(s.kpis[def.id].history.length).toBeLessThanOrEqual(MAX_HISTORY);
    }
  });

  it('eventos são limitados a MAX_EVENTS e ordenados do mais recente', () => {
    let s = createInitialState(5);
    for (let i = 0; i < 200; i++) s = tick(s);
    expect(s.events.length).toBeLessThanOrEqual(MAX_EVENTS);
    for (let i = 1; i < s.events.length; i++) {
      expect(s.events[i - 1]!.simSecond).toBeGreaterThanOrEqual(s.events[i]!.simSecond);
    }
  });

  it('eventos nunca contêm < > " \' & (higienizados)', () => {
    let s = createInitialState(5);
    for (let i = 0; i < 50; i++) s = tick(s);
    for (const e of s.events) {
      expect(e.message).not.toMatch(/[<>"'&]/);
      expect(e.message.length).toBeGreaterThan(0);
    }
  });

  it('anomalias têm score 0–100 e lista limitada', () => {
    let s = createInitialState(2026);
    let sawAnomaly = false;
    for (let i = 0; i < 600; i++) {
      s = tick(s);
      if (s.anomalies.length > 0) sawAnomaly = true;
      expect(s.anomalies.length).toBeLessThanOrEqual(8);
      for (const a of s.anomalies) {
        expect(a.score).toBeGreaterThanOrEqual(0);
        expect(a.score).toBeLessThanOrEqual(100);
      }
    }
    // Em 600 ticks (~20 min simulados) ao menos uma anomalia aparece.
    expect(sawAnomaly || s.anomaliesTotal > 0).toBe(true);
  });

  it('atividade por região fica em [0.1, 1]', () => {
    let s = createInitialState(77);
    for (let i = 0; i < 100; i++) {
      s = tick(s);
      for (const v of Object.values(s.activity)) {
        expect(v).toBeGreaterThanOrEqual(0.1);
        expect(v).toBeLessThanOrEqual(1);
      }
      expect(maxRegionActivity(s)).toBeLessThanOrEqual(1);
    }
  });

  it('incidente, quando existe, tem região válida e prazo', () => {
    let s = createInitialState(31);
    for (let i = 0; i < 200; i++) {
      s = tick(s);
      if (s.incident) {
        expect(REGIONS.map((r) => r.id)).toContain(s.incident.regionId);
        expect(s.incident.untilTick).toBeGreaterThanOrEqual(s.tick);
        expect(s.incident.kind.length).toBeGreaterThan(0);
      }
    }
  });
});
