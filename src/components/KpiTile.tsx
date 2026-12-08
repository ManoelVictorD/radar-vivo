import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { GridComponent } from 'echarts/components';
import { LineChart } from 'echarts/charts';
import { CanvasRenderer } from 'echarts/renderers';
import { formatDeltaPct, formatNumber } from '../lib/format';
import type { KpiState } from '../lib/types';

echarts.use([GridComponent, LineChart, CanvasRenderer]);

interface KpiTileProps {
  kpi: KpiState;
  /** true quando subir é bom (ex.: SLA); false quando subir é ruim. */
  goodWhenUp: boolean;
  /** true quando há anomalia ativa neste KPI. */
  alert: boolean;
}

/**
 * Tile de KPI com sparkline (ECharts).
 *
 * O gráfico é desenhado por canvas e recriado quando o histórico muda;
 * o contêiner é destruído no unmount (sem vazamento de instância).
 */
export default function KpiTile({ kpi, goodWhenUp, alert }: KpiTileProps) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const { def, value, history, deltaPct } = kpi;

  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    const up = deltaPct >= 0;
    const good = up === goodWhenUp;
    const color = alert ? '#f87171' : good ? '#4ade80' : '#f59e0b';
    chart.setOption({
      animation: false,
      grid: { left: 0, right: 0, top: 4, bottom: 0 },
      xAxis: { type: 'category', show: false, data: history.map((_, i) => i) },
      yAxis: { type: 'value', show: false, min: def.min, max: def.max },
      series: [
        {
          type: 'line',
          data: history,
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 2, color },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: alert ? 'rgba(248,113,113,0.35)' : 'rgba(74,222,128,0.25)' },
                { offset: 1, color: 'rgba(74,222,128,0)' },
              ],
            },
          },
        },
      ],
      tooltip: { show: false },
    });
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
      chart.dispose();
    };
  }, [history, def.min, def.max, deltaPct, goodWhenUp, alert]);

  const deltaClass =
    Math.abs(deltaPct) < 0.05
      ? 'flat'
      : deltaPct > 0
        ? goodWhenUp
          ? 'up-good'
          : 'up-bad'
        : goodWhenUp
          ? 'down-bad'
          : 'down-good';

  return (
    <div className={`kpi${alert ? ' alert' : ''}`} role="group" aria-label={def.label}>
      <div className="kpi-label">{def.label}</div>
      <div className="kpi-value">
        {def.id === 'receitaHora' ? (
          <>R$ {formatNumber(value, 0)}</>
        ) : (
          <>
            {formatNumber(value, def.decimals)}
            <span className="unit"> {def.unit}</span>
          </>
        )}
      </div>
      <div className={`kpi-delta ${deltaClass}`}>
        {formatDeltaPct(deltaPct)} <span>vs. 20 s atrás</span>
      </div>
      <div className="spark" ref={chartRef} aria-hidden="true" />
    </div>
  );
}
