/**
 * Gerador pseudoaleatório determinístico (mulberry32).
 *
 * A simulação do radar-vivo é determinística por semente: os mesmos
 * parâmetros geram a mesma sequência de eventos. Isso permite que os
 * testes, o CI e o navegador vejam a mesma operação — e que um bug de
 * simulação seja reproduzível.
 */
export type Rng = () => number;

/** Cria um PRNG com a semente informada. Semente 0 é tratada como 1. */
export function createRng(seed: number): Rng {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Número em [min, max). */
export function range(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min);
}

/** Inteiro em [min, max] (inclusive). */
export function intRange(rng: Rng, min: number, max: number): number {
  return Math.floor(range(rng, min, max + 1));
}

/** Escolhe um elemento da lista (lista vazia devolve undefined). */
export function pick<T>(rng: Rng, list: readonly T[]): T | undefined {
  if (list.length === 0) return undefined;
  return list[Math.floor(rng() * list.length)];
}

/**
 * Ruído aproximadamente gaussiano em [-1, 1] (soma de 3 uniformes).
 * Usado para o passeio aleatório dos KPIs — evita saltos irreais.
 */
export function gaussian(rng: Rng): number {
  return (rng() + rng() + rng() - 1.5) / 1.5;
}
