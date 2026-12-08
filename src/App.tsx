import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import AnomalyRadar from './components/AnomalyRadar';
import EventFeed from './components/EventFeed';
import KpiTile from './components/KpiTile';
import { radarScores } from './lib/anomaly';
import { formatClock } from './lib/format';
import { KPI_DEFINITIONS, REGIONS, regionName } from './lib/regions';
import { createInitialState, maxRegionActivity, tick } from './lib/simulation';
import { parseRegionFilter, parseSpeed, SPEEDS } from './lib/filters';
import type { RegionFilter } from './lib/filters';
import type { TypeFilter } from './lib/filters';
import type { SimState } from './lib/types';

const DEFAULT_SEED = 20261208;

// O globo 3D (Three.js) é o chunk pesado — carrega sob demanda para o
// primeiro paint não esperar por ele.
const Globe3D = lazy(() => import('./components/Globe3D'));

function activityLabel(v: number): string {
  if (v >= 0.8) return 'sob pressão';
  if (v >= 0.62) return 'atenção';
  return 'normal';
}

export default function App() {
  const [state, setState] = useState<SimState>(() => createInitialState(DEFAULT_SEED));
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('todas');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('todos');
  const [feedPaused, setFeedPaused] = useState(false);

  // O relógio da simulação avança 2 s por tick; a velocidade só muda
  // o intervalo entre ticks (0,5x = 4 s; 4x = 0,5 s).
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setState((prev) => tick(prev));
    }, 2000 / speed);
    return () => window.clearInterval(id);
  }, [running, speed]);

  const scores = useMemo(
    () =>
      radarScores({
        pedidosMin: state.kpis.pedidosMin.value,
        sla: state.kpis.sla.value,
        tempoMedio: state.kpis.tempoMedio.value,
        falhas: state.kpis.falhas.value,
        receitaHora: state.kpis.receitaHora.value,
        maxRegionActivity: maxRegionActivity(state),
      }),
    [state],
  );

  const anomalyKpiIds = new Set(state.anomalies.map((a) => a.kpiId));
  const statusText =
    state.anomalies.length === 0
      ? 'Operação dentro do padrão'
      : `${state.anomalies.length} anomalia(s) ativa(s) — olhar o radar`;

  const reset = (): void => {
    const seed = Math.floor(Math.random() * 90000) + 10000;
    setState(createInitialState(seed));
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <h1>
            Radar<span className="radar-dot">•</span>vivo
          </h1>
          <p>Torre de controle de operações em tempo real — Vetor Logística (operação fictícia)</p>
          <span className="sim-badge">DADOS SIMULADOS — NENHUM NÚMERO É REAL</span>
        </div>
        <div>
          <span className={`live-pill${running ? '' : ' paused'}`}>
            <span className="pulse" />
            {running ? 'Ao vivo' : 'Pausado'}
          </span>
          <div className="clock" style={{ marginTop: 8 }}>
            <small>Relógio da operação</small>
            {formatClock(state.simSecond)}
          </div>
        </div>
      </header>

      <div className="panel controls" role="group" aria-label="Controles da simulação">
        <div className="group">
          <button
            type="button"
            className="primary"
            onClick={() => setRunning((r) => !r)}
            aria-pressed={running}
          >
            {running ? '⏸ Pausar simulação' : '▶ Retomar simulação'}
          </button>
        </div>
        <div className="group">
          <label htmlFor="speed">Velocidade</label>
          <select
            id="speed"
            value={speed}
            onChange={(e) => setSpeed(parseSpeed(e.target.value))}
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>
        </div>
        <div className="group">
          <label htmlFor="region">Foco</label>
          <select
            id="region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(parseRegionFilter(e.target.value))}
          >
            <option value="todas">Todas as regiões</option>
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div className="group">
          <button type="button" onClick={reset}>
            ↺ Reiniciar simulação
          </button>
        </div>
        {state.incident && (
          <span className="incident" role="alert">
            Incidente: {state.incident.kind} em {regionName(state.incident.regionId)}
          </span>
        )}
      </div>

      <main className="grid">
        <section className="panel span-kpis" aria-label="Indicadores principais">
          <h2>
            <span className="accent">●</span> Pulso da operação — {statusText}
          </h2>
          <p className="hint">
            Atualiza a cada 2 segundos (em 1x). A variação é contra os últimos 20 segundos.
          </p>
          <div className="kpi-row">
            {KPI_DEFINITIONS.map((def) => (
              <KpiTile
                key={def.id}
                kpi={state.kpis[def.id]}
                goodWhenUp={!def.lowerIsBetter}
                alert={anomalyKpiIds.has(def.id)}
              />
            ))}
          </div>
        </section>

        <section className="panel span-globe" aria-label="Globo de atividade por região">
          <h2>
            <span className="accent">●</span> Atividade por região — globo 3D
          </h2>
          <p className="hint">
            Arraste para girar. O tamanho e a cor do pin mostram a pressão da região; os arcos
            partem do hub de São Paulo.
          </p>
          <Suspense
            fallback={
              <div className="globe-wrap">
                <div className="globe-fallback">
                  <p>Carregando o globo 3D…</p>
                </div>
              </div>
            }
          >
            <Globe3D activity={state.activity} />
          </Suspense>
          <div className="globe-legend">
            {REGIONS.map((r) => {
              const act = state.activity[r.id] ?? 0.5;
              const color = act >= 0.8 ? '#f87171' : act >= 0.62 ? '#f59e0b' : '#4ade80';
              return (
                <span key={r.id}>
                  <span className="dot" style={{ background: color }} />
                  <b>{r.name}</b> {activityLabel(act)}
                </span>
              );
            })}
          </div>
        </section>

        <section className="panel span-radar" aria-label="Radar de anomalias">
          <h2>
            <span className="accent">●</span> Radar de anomalias
          </h2>
          <p className="hint">
            Risco por dimensão (0–100) contra a linha de base do dia. Maior = mais anômalo.
          </p>
          <AnomalyRadar
            scores={scores}
            anomalies={state.anomalies}
            anomaliesTotal={state.anomaliesTotal}
          />
        </section>

        <section className="panel span-feed" aria-label="Eventos ao vivo">
          <h2>
            <span className="accent">●</span> Eventos ao vivo
          </h2>
          <p className="hint">
            O stream nasce do estado da operação — atraso, falha e alerta aparecem quando a
            simulação degrada, não por sorteio solto.
          </p>
          <EventFeed
            events={state.events}
            regionFilter={regionFilter}
            typeFilter={typeFilter}
            paused={feedPaused}
            onRegionFilter={setRegionFilter}
            onTypeFilter={setTypeFilter}
            onTogglePause={() => setFeedPaused((p) => !p)}
          />
        </section>
      </main>

      <footer className="footer">
        <p>
          <strong>Radar-vivo 1.0.0.</strong> Todos os dados são <strong>simulados</strong> de
          uma operação logística fictícia (Vetor Logística) e servem para demonstrar a torre de
          controle — não representam nenhuma empresa real, nenhum pedido real e nenhum valor
          real. Nenhum dado sai do navegador; não há conta, servidor, analytics ou rastreador.
        </p>
        <p>
          Como usar: pause a simulação para inspecionar um instante, acelere para ver o dia
          passar, filtre o feed por região e tipo, e use o radar para decidir onde agir
          primeiro.
        </p>
      </footer>
    </div>
  );
}
