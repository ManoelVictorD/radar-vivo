import { describe, expect, it } from 'vitest';
import { detectAnomaly, radarScores, zScore, zToScore } from '../src/lib/anomaly';

describe('zScore', () => {
  it('null com janela curta demais (< 8 valores)', () => {
    expect(zScore([1, 2, 3], 10)).toBeNull();
  });

  it('null com série constante (desvio 0 — estabilidade não é anomalia)', () => {
    expect(zScore(Array(20).fill(50), 50)).toBeNull();
    expect(zScore(Array(20).fill(50), 90)).toBeNull();
  });

  it('valor no padrão tem |z| pequeno', () => {
    const history = [40, 41, 42, 43, 44, 45, 44, 43, 42, 41, 40, 41, 42, 43, 44, 45, 44, 43, 42, 41];
    const z = zScore(history, 42);
    expect(z).not.toBeNull();
    expect(Math.abs(z as number)).toBeLessThan(1);
  });

  it('valor extremo tem |z| grande', () => {
    const history = [40, 41, 42, 43, 44, 45, 44, 43, 42, 41, 40, 41, 42, 43, 44, 45, 44, 43, 42, 41];
    const z = zScore(history, 90);
    expect(z).not.toBeNull();
    expect(z as number).toBeGreaterThan(5);
  });
});

describe('zToScore', () => {
  it('abaixo do limiar é 0', () => {
    expect(zToScore(0)).toBe(0);
    expect(zToScore(2.4)).toBe(0);
    expect(zToScore(-2.4)).toBe(0);
  });

  it('no limiar começa em 40 e cresce até 100', () => {
    expect(zToScore(2.5)).toBe(40);
    expect(zToScore(5)).toBe(100);
    expect(zToScore(9)).toBe(100);
    const mid = zToScore(3.75);
    expect(mid).toBeGreaterThan(40);
    expect(mid).toBeLessThan(100);
  });
});

describe('detectAnomaly', () => {
  const base = {
    kpiId: 'sla' as const,
    regionId: 'sp' as const,
    simSecond: 120,
    clock: '00:02:00',
    id: 'an-1-sla',
  };

  it('detecta anomalia quando o valor sai do padrão', () => {
    const history = Array.from({ length: 20 }, (_, i) => 94 + (i % 3) * 0.4);
    const found = detectAnomaly({ ...base, history, current: 82 });
    expect(found).not.toBeNull();
    expect(found?.score).toBeGreaterThanOrEqual(40);
    expect(found?.level).toBeDefined();
    expect(found?.detail).toContain('Entregas no prazo');
  });

  it('não detecta quando o valor está no padrão', () => {
    const history = Array.from({ length: 20 }, (_, i) => 94 + (i % 3) * 0.4);
    expect(detectAnomaly({ ...base, history, current: 94.5 })).toBeNull();
  });

  it('não detecta com histórico curto', () => {
    expect(detectAnomaly({ ...base, history: [94, 94, 94], current: 50 })).toBeNull();
  });
});

describe('radarScores', () => {
  it('todos os eixos ficam em 0–100', () => {
    const { current, baseline } = radarScores({
      pedidosMin: 42,
      sla: 94.5,
      tempoMedio: 38,
      falhas: 1.8,
      receitaHora: 18400,
      maxRegionActivity: 0.6,
    });
    for (const v of [...Object.values(current), ...Object.values(baseline)]) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });

  it('piora visível quando os KPIs degradam', () => {
    const bom = radarScores({
      pedidosMin: 42,
      sla: 94.5,
      tempoMedio: 38,
      falhas: 1.8,
      receitaHora: 18400,
      maxRegionActivity: 0.5,
    });
    const ruim = radarScores({
      pedidosMin: 20,
      sla: 83,
      tempoMedio: 70,
      falhas: 6,
      receitaHora: 9000,
      maxRegionActivity: 1,
    });
    expect(ruim.current['SLA']).toBeGreaterThan(bom.current['SLA']);
    expect(ruim.current['Latência']).toBeGreaterThan(bom.current['Latência']);
    expect(ruim.current['Falhas']).toBeGreaterThan(bom.current['Falhas']);
    expect(ruim.current['Capacidade']).toBeGreaterThan(bom.current['Capacidade']);
  });
});
