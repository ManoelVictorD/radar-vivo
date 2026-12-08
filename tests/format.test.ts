import { describe, expect, it } from 'vitest';
import { clamp, formatBRL, formatClock, formatDeltaPct, formatNumber, sanitizeText } from '../src/lib/format';

describe('clamp', () => {
  it('limita aos extremos', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
  });

  it('NaN/Infinity viram o fallback (nunca quebram a tela)', () => {
    expect(clamp(NaN, 0, 10)).toBe(0);
    expect(clamp(Infinity, 0, 10, 7)).toBe(7);
  });
});

describe('formatBRL', () => {
  it('formata em pt-BR sem centavos', () => {
    expect(formatBRL(18400)).toBe('R$ 18.400');
  });

  it('valor inválido vira placeholder, não exceção', () => {
    expect(formatBRL(NaN)).toBe('R$ —');
  });

  it('-0 não ganha sinal espúrio (regressão achada pelo teste de propriedade)', () => {
    expect(formatBRL(-0)).toBe('R$ 0');
    expect(formatBRL(-0.4)).toBe('R$ 0');
  });
});

describe('formatNumber', () => {
  it('separador de milhar pt-BR', () => {
    expect(formatNumber(1234)).toBe('1.234');
    expect(formatNumber(94.5, 1)).toBe('94,5');
  });

  it('valor inválido vira —', () => {
    expect(formatNumber(NaN)).toBe('—');
  });
});

describe('formatDeltaPct', () => {
  it('sinal +/− explícito', () => {
    expect(formatDeltaPct(3.2)).toBe('+3,2%');
    expect(formatDeltaPct(-1)).toBe('−1,0%');
    expect(formatDeltaPct(0)).toBe('0,0%');
  });
});

describe('formatClock', () => {
  it('HH:MM:SS com zeros à esquerda', () => {
    expect(formatClock(0)).toBe('00:00:00');
    expect(formatClock(3661)).toBe('01:01:01');
    expect(formatClock(86399)).toBe('23:59:59');
  });

  it('negativo vira 00:00:00', () => {
    expect(formatClock(-5)).toBe('00:00:00');
  });
});

describe('sanitizeText', () => {
  it('remove < > " \' & e controles', () => {
    expect(sanitizeText('<script>alert("x")</script>')).not.toContain('<');
    expect(sanitizeText('a & b "c"')).toBe('a  b c');
  });

  it('limita o tamanho', () => {
    expect(sanitizeText('x'.repeat(500), 10)).toHaveLength(10);
  });

  it('entrada não-string vira string vazia', () => {
    expect(sanitizeText(undefined as unknown as string)).toBe('');
  });
});
