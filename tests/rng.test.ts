import { describe, expect, it } from 'vitest';
import { createRng, gaussian, intRange, pick, range } from '../src/lib/rng';

describe('createRng', () => {
  it('é determinístico: mesma semente, mesma sequência', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 50; i++) expect(a()).toBe(b());
  });

  it('sementes diferentes geram sequências diferentes', () => {
    const a = createRng(1);
    const b = createRng(2);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).not.toEqual(seqB);
  });

  it('sempre devolve valores em [0, 1)', () => {
    const rng = createRng(7);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('semente 0 não trava (vira 1)', () => {
    const rng = createRng(0);
    expect(rng()).toBeGreaterThanOrEqual(0);
    expect(rng()).toBeLessThan(1);
  });
});

describe('range / intRange / pick', () => {
  it('range respeita [min, max)', () => {
    const rng = createRng(3);
    for (let i = 0; i < 200; i++) {
      const v = range(rng, 10, 20);
      expect(v).toBeGreaterThanOrEqual(10);
      expect(v).toBeLessThan(20);
    }
  });

  it('intRange respeita [min, max] inclusive', () => {
    const rng = createRng(3);
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) {
      const v = intRange(rng, 1, 3);
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(3);
      seen.add(v);
    }
    expect(seen.size).toBe(3);
  });

  it('pick devolve um elemento da lista', () => {
    const rng = createRng(9);
    expect(pick(rng, ['a', 'b', 'c'])).toMatch(/^[abc]$/);
  });

  it('pick de lista vazia devolve undefined (não quebra)', () => {
    expect(pick(createRng(9), [])).toBeUndefined();
  });
});

describe('gaussian', () => {
  it('fica em [-1, 1] e tem média próxima de 0', () => {
    const rng = createRng(11);
    const values = Array.from({ length: 1000 }, () => gaussian(rng));
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(-1);
      expect(v).toBeLessThanOrEqual(1);
    }
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    expect(Math.abs(avg)).toBeLessThan(0.1);
  });
});
