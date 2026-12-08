import type { KpiDefinition, KpiId, Region, RegionId } from './types';

/**
 * Regiões da operação fictícia "Vetor Logística".
 *
 * Coordenadas reais de cidades brasileiras (geografia pública), mas os
 * volumes, os centros de distribuição e todos os números da operação
 * são fictícios — a empresa não existe.
 */
export const REGIONS: readonly Region[] = [
  { id: 'sp', name: 'São Paulo', hub: 'CD Guarulhos', lat: -23.55, lon: -46.63, weight: 0.28 },
  { id: 'rj', name: 'Rio de Janeiro', hub: 'CD Duque de Caxias', lat: -22.91, lon: -43.17, weight: 0.14 },
  { id: 'bh', name: 'Belo Horizonte', hub: 'CD Contagem', lat: -19.92, lon: -43.94, weight: 0.12 },
  { id: 'curitiba', name: 'Curitiba', hub: 'CD São José dos Pinhais', lat: -25.43, lon: -49.27, weight: 0.11 },
  { id: 'poa', name: 'Porto Alegre', hub: 'CD Canoas', lat: -30.03, lon: -51.23, weight: 0.1 },
  { id: 'salvador', name: 'Salvador', hub: 'CD Camaçari', lat: -12.97, lon: -38.5, weight: 0.09 },
  { id: 'recife', name: 'Recife', hub: 'CD Jaboatão', lat: -8.05, lon: -34.9, weight: 0.08 },
  { id: 'manaus', name: 'Manaus', hub: 'CD Distrito Industrial', lat: -3.12, lon: -60.02, weight: 0.08 },
];

export const REGION_BY_ID: Record<RegionId, Region> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r]),
) as Record<RegionId, Region>;

export function regionName(id: RegionId): string {
  return REGION_BY_ID[id]?.name ?? 'Região desconhecida';
}

/** Definições dos KPIs da torre de controle. */
export const KPI_DEFINITIONS: readonly KpiDefinition[] = [
  {
    id: 'pedidosMin',
    label: 'Pedidos / min',
    unit: 'ped/min',
    min: 18,
    max: 96,
    baseline: 42,
    lowerIsBetter: false,
    decimals: 0,
  },
  {
    id: 'sla',
    label: 'Entregas no prazo',
    unit: '%',
    min: 82,
    max: 99.4,
    baseline: 94.5,
    lowerIsBetter: false,
    decimals: 1,
  },
  {
    id: 'tempoMedio',
    label: 'Tempo médio de ciclo',
    unit: 'min',
    min: 24,
    max: 74,
    baseline: 38,
    lowerIsBetter: true,
    decimals: 0,
  },
  {
    id: 'falhas',
    label: 'Taxa de falha',
    unit: '%',
    min: 0.4,
    max: 6.5,
    baseline: 1.8,
    lowerIsBetter: true,
    decimals: 1,
  },
  {
    id: 'receitaHora',
    label: 'Receita / hora',
    unit: 'R$',
    min: 8200,
    max: 34200,
    baseline: 18400,
    lowerIsBetter: false,
    decimals: 0,
  },
];

export const KPI_BY_ID: Record<KpiId, KpiDefinition> = Object.fromEntries(
  KPI_DEFINITIONS.map((k) => [k.id, k]),
) as Record<KpiId, KpiDefinition>;

/** Eixos do radar de anomalias, na ordem de exibição. */
export const RADAR_AXES = [
  'Volume',
  'SLA',
  'Latência',
  'Falhas',
  'Capacidade',
  'Custo',
] as const;
