import { REGIONS } from '../lib/regions';
import { parseRegionFilter, parseTypeFilter } from '../lib/filters';
import type { RegionFilter, TypeFilter } from '../lib/filters';
import type { EventType, OpEvent } from '../lib/types';

export type { RegionFilter, TypeFilter } from '../lib/filters';

interface EventFeedProps {
  events: OpEvent[];
  regionFilter: RegionFilter;
  typeFilter: TypeFilter;
  paused: boolean;
  onRegionFilter: (value: RegionFilter) => void;
  onTypeFilter: (value: TypeFilter) => void;
  onTogglePause: () => void;
}

const TYPE_LABEL: Record<EventType, string> = {
  pedido: 'Pedido',
  entrega: 'Entrega',
  atraso: 'Atraso',
  falha: 'Falha',
  alerta: 'Alerta',
  recuperacao: 'Recuperação',
};

/**
 * Stream de eventos ao vivo — o mais recente no topo.
 * Pausa congela a lista na tela (a simulação continua por baixo);
 * os filtros cortam por região e por tipo sem parar o fluxo.
 */
export default function EventFeed({
  events,
  regionFilter,
  typeFilter,
  paused,
  onRegionFilter,
  onTypeFilter,
  onTogglePause,
}: EventFeedProps) {
  const filtered = events.filter(
    (e) =>
      (regionFilter === 'todas' || e.regionId === regionFilter) &&
      (typeFilter === 'todos' || e.type === typeFilter),
  );

  return (
    <div>
      <div className="feed-tools">
        <label htmlFor="feed-region">Região</label>
        <select
          id="feed-region"
          value={regionFilter}
          onChange={(e) => onRegionFilter(parseRegionFilter(e.target.value))}
        >
          <option value="todas">Todas as regiões</option>
          {REGIONS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <label htmlFor="feed-type">Tipo</label>
        <select
          id="feed-type"
          value={typeFilter}
          onChange={(e) => onTypeFilter(parseTypeFilter(e.target.value))}
        >
          <option value="todos">Todos os tipos</option>
          {(Object.keys(TYPE_LABEL) as EventType[]).map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </select>
        <button type="button" onClick={onTogglePause} aria-pressed={paused}>
          {paused ? '▶ Retomar feed' : '⏸ Pausar feed'}
        </button>
        <span className="count">
          {filtered.length} de {events.length} eventos
        </span>
      </div>
      {filtered.length === 0 ? (
        <p className="empty-note">
          Nenhum evento com esses filtros. Ajuste a região ou o tipo — ou aguarde o próximo
          tick da simulação.
        </p>
      ) : (
        <ul className="event-list" tabIndex={0} aria-label="Eventos recentes da operação (lista rolável)" aria-live={paused ? 'off' : 'polite'}>
          {filtered.map((e) => (
            <li key={e.id} className={e.severity}>
              <span className="event-clock">{e.clock}</span>
              <span className={`event-type ${e.type}`}>{TYPE_LABEL[e.type]}</span>
              <span className="event-msg">{e.message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
