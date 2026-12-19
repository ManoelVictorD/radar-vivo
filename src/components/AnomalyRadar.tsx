import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { LegendComponent, RadarComponent, TooltipComponent } from 'echarts/components';
import { RadarChart } from 'echarts/charts';
import { CanvasRenderer } from 'echarts/renderers';
import { RADAR_AXES, regionName } from '../lib/regions';
import type { Anomaly, RadarScores } from '../lib/types';

echarts.use([RadarChart, RadarComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

interface AnomalyRadarProps {
  scores: RadarScores;
  anomalies: Anomaly[];
  anomaliesTotal: number;
}

const LEVEL_LABEL: Record<Anomaly['level'], string> = {
  moderada: 'Moderada',
  alta: 'Alta',
  critica: 'Crítica',
};

/**
 * Radar de anomalias (ECharts) + lista ranqueada do que corrigir primeiro.
 * Quando não há anomalia ativa, o painel diz isso explicitamente — o
 * silêncio do radar é informação, não ausência de dado.
 */
export default function AnomalyRadar({ scores, anomalies, anomaliesTotal }: AnomalyRadarProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chart.setOption({
      animation: false,
      legend: {
        bottom: 0,
        textStyle: { color: '#9ca3af', fontSize: 11 },
        data: ['Agora', 'Linha de base'],
      },
      radar: {
        indicator: RADAR_AXES.map((name) => ({ name, max: 100 })),
        axisName: { color: '#e5e7eb', fontSize: 11 },
        splitLine: { lineStyle: { color: '#374151' } },
        splitArea: { areaStyle: { color: ['rgba(31,41,55,0.6)', 'rgba(16,24,32,0.6)'] } },
        axisLine: { lineStyle: { color: '#374151' } },
      },
      series: [
        {
          type: 'radar',
          data: [
            {
              name: 'Agora',
              value: RADAR_AXES.map((a) => scores.current[a]),
              lineStyle: { color: '#4ade80', width: 2 },
              itemStyle: { color: '#4ade80' },
              areaStyle: { color: 'rgba(74,222,128,0.18)' },
            },
            {
              name: 'Linha de base',
              value: RADAR_AXES.map((a) => scores.baseline[a]),
              lineStyle: { color: '#22d3ee', width: 1, type: 'dashed' },
              itemStyle: { color: '#22d3ee' },
              areaStyle: { color: 'rgba(34,211,238,0.06)' },
            },
          ],
        },
      ],
      tooltip: { trigger: 'item' },
    });
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.dispose();
    };
  }, [scores]);

  return (
    <div>
      <div className="radar-chart" ref={chartRef} role="img" aria-label="Radar de anomalias por dimensão" />
      <h2 style={{ marginTop: 12 }}>
        <span className="accent">Anomalias ativas</span> — o que olhar primeiro
      </h2>
      {anomalies.length === 0 ? (
        <p className="empty-note">
          <b>Nenhuma anomalia ativa.</b> Todos os KPIs estão dentro do padrão das últimas
          horas. Total detectado nesta sessão: {anomaliesTotal}.
        </p>
      ) : (
        <>
          <p className="hint">
            {anomalies.length} ativa(s) · {anomaliesTotal} detectada(s) nesta sessão.
          </p>
          <ul className="anomaly-list">
            {anomalies.map((a) => (
              <li key={a.id} className={a.level}>
                <div className="anomaly-head">
                  <span>
                    {a.dimension} · {regionName(a.regionId)}
                  </span>
                  <span className="anomaly-score">
                    {a.score}/100 · {LEVEL_LABEL[a.level]}
                  </span>
                </div>
                <p className="anomaly-detail">
                  {a.detail} · {a.clock}
                </p>
                <div className="score-bar" aria-hidden="true">
                  <i style={{ width: `${a.score}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
