// A46 — fuzz property-based (fast-check) dos parsers/formatadores puros:
// entrada forjada nunca quebra nem sai da allowlist (A9/A10).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseRegionFilter, parseSpeed, parseTypeFilter } from '../src/lib/filters';
import { clamp, formatBRL, formatDeltaPct, formatNumber } from '../src/lib/format';

const runs = Number(process.env.FUZZ_RUNS ?? 1000);

describe('fuzz parsers e formatadores', () => {
  it('parseSpeed so devolve velocidade da allowlist', () => {
    fc.assert(fc.property(fc.string(), (s) => {
      expect([0.5, 1, 2, 4]).toContain(parseSpeed(s));
    }), { numRuns: runs });
  });
  it('filtros forjados caem no padrao seguro', () => {
    fc.assert(fc.property(fc.string(), (s) => {
      expect(typeof parseRegionFilter(s)).toBe('string');
      expect(typeof parseTypeFilter(s)).toBe('string');
    }), { numRuns: runs });
  });
  it('clamp respeita a faixa e formatadores nunca lancam', () => {
    fc.assert(fc.property(fc.double(), fc.double(), (v, d) => {
      const c = clamp(v, 0, 100);
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThanOrEqual(100);
      expect(typeof formatBRL(v)).toBe('string');
      expect(typeof formatNumber(v, d)).toBe('string');
      expect(typeof formatDeltaPct(v)).toBe('string');
    }), { numRuns: runs });
  });
});
