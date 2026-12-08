/**
 * filters.test.ts — teste adversário (A21): valores forjados nos <select>.
 *
 * O valor do <select> vem do DOM e pode ser forjado (ex.: via DevTools,
 * um <option> com value="abc", "0", "9999" ou "<script>"). Cada valor
 * forjado tem que cair no padrão seguro — nunca virar estado inválido:
 * velocidade NaN/0 não pode travar nem disparar o relógio, região/tipo
 * desconhecidos não podem esvaziar o feed nem vazar para a tela.
 */
import { describe, expect, it } from 'vitest';
import { parseRegionFilter, parseSpeed, parseTypeFilter } from '../src/lib/filters';

describe('velocidade forjada cai em 1x', () => {
  it.each([
    ['abc', 1],
    ['0', 1],
    ['-1', 1],
    ['9999', 1],
    ['NaN', 1],
    ['Infinity', 1],
    ['', 1],
    ['<script>alert(1)</script>', 1],
    ['1; DROP TABLE filtros', 1],
  ])('%s → 1', (raw, expected) => {
    expect(parseSpeed(raw)).toBe(expected);
  });

  it('valores permitidos passam intactos', () => {
    expect(parseSpeed('0.5')).toBe(0.5);
    expect(parseSpeed('1')).toBe(1);
    expect(parseSpeed('2')).toBe(2);
    expect(parseSpeed('4')).toBe(4);
  });

  it('nenhum valor forjado produz NaN, 0 ou Infinity no intervalo', () => {
    for (const raw of ['abc', '0', '9999', '', 'NaN']) {
      const delay = 2000 / parseSpeed(raw);
      expect(Number.isFinite(delay)).toBe(true);
      expect(delay).toBeGreaterThan(0);
    }
  });
});

describe('região forjada cai em "todas"', () => {
  it.each([
    ['xx', 'todas'],
    ['<script>alert(1)</script>', 'todas'],
    ['../../etc/passwd', 'todas'],
    ['SP', 'todas'],
    ['', 'todas'],
    ['todas OR 1=1', 'todas'],
  ])('%s → todas', (raw, expected) => {
    expect(parseRegionFilter(raw)).toBe(expected);
  });

  it('regiões reais passam intactas', () => {
    expect(parseRegionFilter('sp')).toBe('sp');
    expect(parseRegionFilter('manaus')).toBe('manaus');
    expect(parseRegionFilter('todas')).toBe('todas');
  });
});

describe('tipo forjado cai em "todos"', () => {
  it.each([
    ['xx', 'todos'],
    ['<img onerror=alert(1)>', 'todos'],
    ['DELETE', 'todos'],
    ['', 'todos'],
    ['PEDIDO', 'todos'],
  ])('%s → todos', (raw, expected) => {
    expect(parseTypeFilter(raw)).toBe(expected);
  });

  it('tipos reais passam intactos', () => {
    expect(parseTypeFilter('falha')).toBe('falha');
    expect(parseTypeFilter('recuperacao')).toBe('recuperacao');
    expect(parseTypeFilter('todos')).toBe('todos');
  });
});
