# radar-vivo — Torre de controle de operações em tempo real

> **Todos os dados são SIMULADOS** de uma operação logística fictícia
> ("Vetor Logística", empresa que não existe). Nenhum número é real,
> nenhum pedido é real, nenhum valor é real. O painel demonstra o que uma
> torre de controle mostra — não a operação de ninguém.

Um gestor de operações não enxerga o que está acontecendo **agora**:
o relatório estático mostra o passado, e a anomalia só aparece quando
já virou prejuízo. O radar-vivo é a "torre de controle" dessa operação:
KPIs com sparkline, stream de eventos ao vivo, radar de anomalias e um
globo 3D com a atividade por região — tudo respirando a cada 2 segundos,
como se fosse um WebSocket (a simulação roda em JS, no navegador; o
deploy é estático).

![Status](https://github.com/ManoelVictorD/radar-vivo/actions/workflows/ci.yml/badge.svg)

## Dor validada (antes de codar)

1. **Quem paga:** gestor/coordenador de operações de e-commerce, logística ou suporte.
2. **Qual dor:** "não sei o que está acontecendo na operação agora — o relatório de ontem não me diz onde está o problema neste minuto".
3. **O que ele usa hoje:** BI com refresh agendado, planilha e relatório estático do dia anterior.
4. **Quanto vale resolver:** cada hora de anomalia não detectada (rota parada, pico de falhas, CD sobrecarregado) vira atraso, reentrega e prejuízo direto.
5. **Como ele descobre o produto:** GitHub/portfólio e LinkedIn.
6. **Menor entregável que prova o valor:** esta torre de controle — KPIs ao vivo, eventos, radar de anomalias e globo 3D, com simulação em JS e deploy estático.

## O que o painel mostra

- **5 tiles de KPI com sparkline (ECharts):** pedidos/min, entregas no prazo, tempo médio de ciclo, taxa de falha e receita/hora — com variação contra os últimos 20 s e destaque quando há anomalia ativa no KPI.
- **Stream de eventos ao vivo:** pedido, entrega, atraso, falha, alerta e recuperação — com pausa do feed e filtros por região e por tipo. Os eventos nascem do estado da operação (atraso e falha aparecem quando a simulação degrada), não de sorteio solto.
- **Radar de anomalias (ECharts):** risco por dimensão (Volume, SLA, Latência, Falhas, Capacidade, Custo) contra a linha de base do dia, + lista ranqueada do que olhar primeiro, com pontuação 0–100 e nível (moderada/alta/crítica).
- **Globo 3D (Three.js):** esfera com grade, pins por região (tamanho e cor = pressão) e arcos partindo do hub de São Paulo. Gira sozinho; arraste para girar manualmente. Sem WebGL, mostra mensagem — nunca tela em branco.
- **Controles:** pausar/retomar a simulação, velocidade (0,5x–4x), foco por região e reinício com nova semente.

## Como rodar

Pré-requisito: **Node ≥ 24.24.0** (o runtime com o patch de segurança vigente — baseline A32).

```bash
npm ci
npm test        # 96 casos expandidos (Vitest; contagem estática 14/12/2026, it.each expandido)
npm run lint
npm run build
npm run preview # abre em http://localhost:4173/radar-vivo/
```

Desenvolvimento: `npm run dev`.

## Como funciona a simulação

- Cada KPI faz um **passeio aleatório com reversão à média** (tende a voltar à linha de base), modulado por um ciclo diário suave e por **incidentes estruturais** temporários (pico de demanda, CD sobrecarregado, rota congestionada, falha de sistema — 4% de chance por tick, durando 12–28 s simulados).
- A detecção de anomalia é por **z-score** sobre janela rolante de 20 valores: |z| ≥ 2,5 vira anomalia; a pontuação 0–100 é |z| mapeado linearmente (2,5 → 40; 5,0 → 100).
- O motor é **determinístico por semente** (`src/lib/simulation.ts`): o mesmo estado inicial gera a mesma sequência — testes, CI e navegador veem a mesma operação.
- 1 tick = 2 s de simulação em velocidade 1x. Histórico limitado a 60 pontos por KPI e 120 eventos (memória limitada por desenho).

## Identidade visual

Identidade própria do projeto — "sala de controle": grafite `#1F2937`, verde-radar `#4ADE80`, ciano `#22D3EE`, fundo `#0C1218`. Não é a paleta da Armadaine (navy/teal/âmbar) nem visual genérico de "IA".

## Arquitetura

Ver [`docs/architecture.md`](docs/architecture.md) — método em 4 passos, decisões e trade-offs.

## Segurança

- Sem segredo no código, sem `http://` fora de localhost, sem dado pessoal real.
- CSP via `<meta>` (compensação do GitHub Pages — baseline A7); **nenhuma dependência externa em runtime** — tudo é empacotado via npm (sem CDN, sem SRI pendente).
- CI com Gitleaks (histórico completo), `npm audit --audit-level=high`, Semgrep SAST com SARIF, Trivy, Scorecard, dependency review, Actions fixadas por SHA + `actions.lock` e job `console` (A39: console totalmente silencioso, verificado em Chrome headless via CDP a cada push/PR — `scripts/console-check.mjs`).
- Modelo de ameaça completo em [`THREAT-MODEL.md`](THREAT-MODEL.md); como reportar vulnerabilidade em [`SECURITY.md`](SECURITY.md).
- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/static/4v6rwg0ckl5ci7qgo49u3p4yq/submit.aspx — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.
## Roadmap

- **v1.1 — alertas configuráveis:** regras (ex.: "SLA < 90% por 1 min") com destaque persistente e registro de ocorrências.
- **v1.2 — replay do dia:** rebobinar a simulação (o motor já é determinístico — falta a UI de scrubber).
- **v2 — dados ao vivo:** conector para planilha/API de rastreamento, com rótulo explícito do que é simulado e do que é real.
- **v2 — exportar instantâneo:** baixar o estado (KPIs + anomalias + eventos) em JSON/CSV para anexar a um chamado.

## Licença

MIT — ver [`LICENSE`](LICENSE).


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).

## Como usar

```bash
npm ci --ignore-scripts
npm run dev
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
