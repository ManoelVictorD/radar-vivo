# Arquitetura — radar-vivo

## Método em 4 passos (system-design-primer)

1. **Esclarecer o problema.** Um gestor de operações não enxerga a operação
   em tempo real: planilha e relatório estático mostram o gargalo só depois
   do prejuízo. O usuário precisa responder em segundos: *estamos bem? o que
   mudou? onde eu ajo?* (princípio "torre de controle, não cockpit de avião").
2. **Definir o modelo.** A operação é um conjunto de 5 KPIs com passeio
   aleatório e reversão à média + 8 regiões com atividade + um stream de
   eventos que nasce do estado (não de sorteio solto) + anomalias por
   z-score. O estado em qualquer tick é função pura do estado anterior e
   de um RNG com semente — determinístico e reproduzível.
3. **Desenhar os componentes.**
   - `src/lib/rng.ts` — PRNG determinístico (mulberry32) + helpers.
   - `src/lib/types.ts` — tipos: regiões, eventos, KPIs, anomalias, estado.
   - `src/lib/regions.ts` — os 8 polos (coordenadas reais de cidades, volumes fictícios) + definições dos KPIs.
   - `src/lib/simulation.ts` — motor puro: `createInitialState(seed)`, `tick(state)`.
   - `src/lib/anomaly.ts` — z-score, pontuação 0–100, radar por dimensão.
   - `src/lib/format.ts` — formatação pt-BR e higienização defensiva.
   - `src/components/KpiTile.tsx` — tile de KPI + sparkline (ECharts, tree-shaken).
   - `src/components/EventFeed.tsx` — stream ao vivo com pausa e filtros.
   - `src/components/AnomalyRadar.tsx` — radar ECharts + lista ranqueada.
   - `src/components/Globe3D.tsx` — globo Three.js (lazy-loaded), pins + arcos.
   - `src/App.tsx` — orquestração: intervalo de tick, filtros, controles.
4. **Identificar gargalos e trade-offs.**
   - O estado é reconstruído a cada tick (2 s): O(1) por KPI, trivial para
     5 KPIs e 120 eventos. Histórico e feed têm teto fixo (60 pontos, 120
     eventos) — memória limitada por desenho.
   - O globo 3D é lazy-loaded (chunk separado de ~482 kB): o primeiro paint
     não espera o Three.js. O bundle principal (React + ECharts tree-shaken)
     tem ~692 kB — teto documentado em `vite.config.ts` (800 kB).
   - Renderização por volume: ECharts usa canvas; o globo usa WebGL. Sem
     WebGL, o globo mostra fallback e o resto continua.
   - Não há backend: custo zero, deploy estático no GitHub Pages. A v2
     (dados ao vivo) vai exigir conector explícito — nunca misturar
     silenciosamente simulado com real.

## Decisões

- **React + Vite + TypeScript** (padrão do programa): tipagem estrita, build rápido.
- **ECharts tree-shaken (`echarts/core`)**: só Line + Radar + componentes usados — o bundle principal caiu de 1.294 kB para 692 kB.
- **Three.js direto (sem React Three Fiber)**: o globo é uma cena imperativa com ciclo de vida próprio; o Fiber adicionaria dependência sem ganho aqui.
- **Simulação determinística por semente**: mesmos dados em todo lugar — testes, CI e navegador veem a mesma operação; um bug de simulação é reproduzível.
- **Dados sintéticos documentados**: nenhum dado real; "SIMULADO" no topo da tela, no rodapé e no README.
- **Acessibilidade**: todo 3D tem equivalente legível (legenda de regiões, lista de anomalias, feed em texto); foco visível; `prefers-reduced-motion` respeitado; `lang="pt-BR"`.

## Segurança

Ver `SECURITY.md` e `THREAT-MODEL.md`. Resumo: sem segredos, sem backend, sem analytics; CSP via `<meta>`; nenhuma dependência externa em runtime; Dependabot + Gitleaks + Semgrep + Trivy no CI.

## Próximos passos / Roadmap

- **v1.1 — alertas configuráveis:** regras com destaque persistente e registro de ocorrências.
- **v1.2 — replay do dia:** scrubber de tempo sobre o motor determinístico.
- **v2 — dados ao vivo:** conector para planilha/API, com rótulo explícito do que é simulado e do que é real.
- **v2 — exportar instantâneo:** JSON/CSV do estado para anexar a chamado.
