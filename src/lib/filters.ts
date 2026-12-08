/**
 * filters.ts — validação fail-closed dos filtros da interface (A9/A21).
 *
 * Os filtros são <select> com opções fixas, mas o valor que chega no
 * onChange vem do DOM — e o DOM pode ser forjado (ex.: via DevTools, um
 * <option> com value="abc" ou value="9999"). Sem validação, um valor
 * forjado vira estado: velocidade NaN faz o setInterval disparar sem
 * pausa (2000/NaN = NaN → intervalo 0), velocidade 0 congela o relógio
 * (2000/0 = Infinity) e região/tipo inválidos esvaziam o feed.
 *
 * Regra: só entra no estado o que está na lista permitida; qualquer
 * outra coisa cai no padrão seguro (1x / todas / todos). Nada do que
 * vem do DOM é confiado sem checar.
 */
import { REGIONS } from './regions';
import type { EventType, RegionId } from './types';

export const SPEEDS = [0.5, 1, 2, 4] as const;
export type Speed = (typeof SPEEDS)[number];

const EVENT_TYPES: readonly EventType[] = [
  'pedido',
  'entrega',
  'atraso',
  'falha',
  'alerta',
  'recuperacao',
];

/** Velocidade: só 0.5/1/2/4 entram; resto vira 1x. */
export function parseSpeed(raw: string): Speed {
  const n = Number(raw);
  if (Number.isFinite(n) && (SPEEDS as readonly number[]).includes(n)) {
    return n as Speed;
  }
  return 1;
}

export type RegionFilter = RegionId | 'todas';

/** Foco por região: só id conhecido ou 'todas'; resto vira 'todas'. */
export function parseRegionFilter(raw: string): RegionFilter {
  if (raw === 'todas') return 'todas';
  return REGIONS.some((r) => r.id === raw) ? (raw as RegionId) : 'todas';
}

export type TypeFilter = EventType | 'todos';

/** Filtro por tipo: só tipo conhecido ou 'todos'; resto vira 'todos'. */
export function parseTypeFilter(raw: string): TypeFilter {
  if (raw === 'todos') return 'todos';
  return (EVENT_TYPES as readonly string[]).includes(raw)
    ? (raw as EventType)
    : 'todos';
}
