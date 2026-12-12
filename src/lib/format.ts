/**
 * Formatação em pt-BR e utilitários defensivos.
 *
 * Tudo aqui é função pura. Nenhuma função confia em entrada externa:
 * valores fora de faixa são limitados, valores inválidos viram
 * substitutos explícitos — nunca exceção (baseline A10).
 */

/** Limita um número a [min, max]; NaN vira `fallback`. */
export function clamp(value: number, min: number, max: number, fallback = min): number {
  if (!Number.isFinite(value)) return fallback;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

const intlBRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
});

/** R$ 18.400 (sem centavos — o painel mostra ordem de grandeza). */
export function formatBRL(value: number): string {
  if (!Number.isFinite(value)) return 'R$ —';
  // -0 formataria como "-R$ 0" (sinal espúrio): normaliza para 0.
  const rounded = Math.round(value);
  return intlBRL.format(rounded === 0 ? 0 : rounded);
}

const intlNum = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Número com separador de milhar pt-BR (ex.: 1.234,5). */
export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '—';
  const d = Number.isFinite(decimals)
    ? Math.min(6, Math.max(0, Math.floor(decimals)))
    : 0;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  }).format(value);
}

/** Percentual com sinal (ex.: +3,2% / −1,0%). */
export function formatDeltaPct(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `${sign}${intlNum.format(Math.abs(value))}%`;
}

/** Relógio HH:MM:SS a partir de segundos desde o início da simulação. */
export function formatClock(simSecond: number): string {
  if (!Number.isFinite(simSecond)) return '00:00:00';
  const total = Math.max(0, Math.floor(simSecond));
  const h = Math.floor(total / 3600) % 24;
  const m = Math.floor(total / 60) % 60;
  const s = total % 60;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * Higieniza texto que vai para a tela: remove < > " ' & e limita o
 * tamanho. Os eventos da simulação já nascem de templates internos, mas
 * a higienização é a segunda barreira (defesa em profundidade — nunca
 * confiar que a fonte "é segura").
 */
export function sanitizeText(text: string, maxLength = 140): string {
  if (typeof text !== 'string') return '';
  // Sem regex de controle (o ESLint barra \x00-\x1f): filtra por código.
  const printable = [...text]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 0x20 && code !== 0x7f;
    })
    .join('');
  return [...printable.replace(/[<>"'&]/g, '')].slice(0, Math.max(0, maxLength)).join('');
}
