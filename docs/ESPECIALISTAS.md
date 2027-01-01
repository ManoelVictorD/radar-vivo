# Especialistas por disciplina — radar-vivo (A110/F93)

Vereditos ESP-01–21 amarrados ao HEAD base `83476ff9e379b74dd1155d23415a464b970a7806` (fechamento
total 17/12/2026; o commit desta passada é o filho direto desse HEAD).
Método por departamento: referência de elite do arsenal
(`~/workspace/referencias-github-arsenal.md`) → decisão no domínio →
evidência executável no repo/CI. Critério verificável: ferramenta real
reprovando no CI (axe critical/serious, visual-regression 1440/768/390,
console/pageerror, lint/typecheck, testes) — veredito sem evidência
seria NÃO PASSA do próprio especialista.

Identidade visual própria: grafite, verde-radar e ciano, mono de console. Domínio: radar/sala de controle em tempo real.

| Departamento | Veredito | Referência → método | Decisão → evidência |
|---|---|---|---|
| ESP-01 Produto/requisitos | PASSA | dor real e critérios de aceite (arsenal §1 app-ideas) | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: README + escopo do domínio |
| ESP-02 Arquitetura de software | PASSA | fronteiras e padrões (arsenal §2 system-design-primer) | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: estrutura src/lib + docs/architecture quando presente |
| ESP-03 UX/UI/design system | PASSA | tokens e personalidade (arsenal §3 awesome-design-systems) | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: tokens CSS + screenshot 1440/768/390 olhado |
| ESP-04 Front-end | PASSA | console zero e estados (arsenal §3 a11yproject) | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: visual-qa/elevacao no CI: console+pageerror |
| ESP-05 Back-end/API | N/A | contratos e validação no servidor (OWASP CheatSheetSeries) | N/A por superfície inexistente: sem API pública (simulação local) |
| ESP-06 Dados/BI | PASSA | frescor e qualidade de dados | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: fonte/data exibidas + workflow de frescor quando há dados |
| ESP-07 Mobile | N/A | touch/offline PWA (arsenal PWA/Web) | N/A por superfície inexistente: sem app mobile |
| ESP-08 Desktop | N/A | empacotamento Electron | N/A por superfície inexistente: sem desktop |
| ESP-09 IoT/embarcado | N/A | firmware/HIL e simulador sem hardware | N/A por superfície inexistente: sem firmware |
| ESP-10 Cloud/DevOps/SRE | PASSA | CI/CD custo zero, actions pinadas por SHA | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: workflows + actions.lock |
| ESP-11 Segurança ofensiva | PASSA | adversarial/abuse cases (OWASP) | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: testes adversariais/fuzz no CI |
| ESP-12 Segurança defensiva/AppSec | PASSA | SAST/DAST/SCA/secret-scan (arsenal §4) | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: CodeQL/ZAP/gitleaks/trivy/socket no CI |
| ESP-13 Privacidade/LGPD | PASSA | minimização e base legal | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: dado local/sem coleta ou consentimento registrado |
| ESP-14 QA/testes | PASSA | PASSA | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: suíte + golden/combinatorial/metamórfico. resolução ESP-14 2026-12-21: 6 linhas GAP da MATRIZ-TESTES fechadas (4 teste novo no CI, 0 evidência existente citada, 2 N/A por superfície); matriz sem GAP. |
| ESP-15 Performance | PASSA | budget medido (ratchet) | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: performance-budget/elevacao no CI |
| ESP-16 Acessibilidade | PASSA | WCAG 2.1 AA, axe reprova critical/serious | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: axe nos 3 viewports = 0 graves |
| ESP-17 Código limpo/higiene | PASSA | A107 lint/format/type, sem monolito >800 | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: lint+typecheck no CI |
| ESP-18 Documentação/DX | PASSA | README executável e onboarding | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: README + docs/ |
| ESP-19 Release/supply chain | PASSA | SBOM, pinning, rollback | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: lockfiles + SBOM/dependency-review |
| ESP-20 Observabilidade/incidente | PASSA | runbook e uptime | decisão aplicada ao domínio (radar/sala de controle em tempo real); evidência: INCIDENT-RESPONSE/uptime quando presente |
| ESP-21 Dados/ML/IA | N/A | eval/drift/prompt injection | N/A por superfície inexistente: sem ML/IA |

## Matriz de cobertura (contemplado × inserido agora)

| Item | Estado |
|---|---|
| Segurança A1–A106, 9 auditores, quíntupla | contemplado, mantido integral |
| Design/QA 3 viewports, estados, console zero, axe | inserido agora onde faltava (visual-qa) |
| A107 código limpo (lint/type/sem monolito) | inserido agora onde faltava |
| A108 matriz de cobertura + cadeia referência→decisão→evidência | inserido agora (este arquivo) |
| A109 testes antecipatórios (golden/combinatorial/metamórfico) | inserido agora |
| A110 especialistas ESP-01–21 | inserido agora (este arquivo) |

## Arsenal 17/12 — aplicação por tipo (29 referências, matriz A108)

| Referência pertinente | Decisão neste repo | Evidência |
|---|---|---|
| style-dictionary/terrazzo | tokens CSS como fonte única da identidade (contrato DTCG como referência, sem trocar build sem medição) | tokens --* no CSS consumidos pela UI |
| ubuwaits/beautiful-web-type | tipografia com prova visual | screenshot 1440/768/390 olhado, hierarquia tipográfica do domínio |
| mocasus/unprompted | arquétipo nomeado + anti-slop | metáfora do domínio registrada acima, folha de contato comparada entre irmãos |
| darkroomengineering/satus | estudar estrutura, nunca copiar identidade | identidade própria preservada |
| frankxai/awesome-motion-design-agent-skills | motion com QA e reduced-motion | skeleton com prefers-reduced-motion; animações desligadas no screenshot |
| 14islands/r3f-scroll-rig + Orillusion/orillusion | 3D/scroll: comparar motor antes de trocar, sem troca sem medição | radar atual dentro do budget |
| gokayfem/glsl-studies + shader-skills + glslViewer | estudar/bancada antes de shader novo | nenhum shader novo nesta passada |

N/A por superfície inexistente nomeada: shader/3D pesado, Kubernetes (kyverno), RAG/memória de agente, mapa geoespacial, tela embarcada, SSO multi-serviço e canvas editável onde o repo não tem essa superfície (ver linha do tipo na matriz 17/12). Watchlist sem licença (edge-ai-for-beginners, Qwen-SVG) não é referência aprovada e não foi usada.

## ESP-01 Produto: passada de 27/12/2026

Veredito ESP-01: PASSA nesta passada, amarrado ao HEAD base `aaa6558d32c5` relido no remoto antes da edição e ao commit filho direto desta passada, que contém este registro; o HEAD final publicado e o CI são conferidos no relatório do grupo H da passada de 27/12/2026 às 06:15. Aplicado em `docs/PRODUTO.md`, preservando tudo o que existia, as oito práticas: feature toggles com ciclo de vida, árvore de oportunidade e solução com North Star sem telemetria afirmada, Kano com 10 itens, 2 por classe nas classes obrigatória, desempenho, atrativa, indiferente e reversa, CD3 com 5 candidatos ordenados pela razão com valores estimados próprios do repo, pré-mortem com 5 causas com mitigação e dono, mapeamento de suposições em desejabilidade, viabilidade e factibilidade com teste mais barato, mapa de impacto de Gojko Adzic com ator, impacto, entregável e suposição, e teste de porta falsa com hipótese, limiar prévio, registro do resultado e retirada do artefato. Nenhum número, usuário, métrica ou amostra inventado; hipótese registrada como hipótese. Vereditos existentes das demais disciplinas preservados sem alteração.

## Torre de controle, passada A200 de 31/12/2026

Base 215b99a1c4631dba23d8e3c34206224e53876d33. A operação é fictícia e declarada simulada, o que muda o risco: o perigo é alerta errado no painel, não dado real vazando.

ESP-08 N/A, porque não há janela desktop: busquei Electron, Tauri e empacotamento próprio e só encontrei página web com globo e KPIs. ESP-09 N/A, porque nenhum sensor ou aparelho alimenta esta torre; os eventos nascem da simulação local. ESP-10 PASSA com caixa-preta no painel abrindo e no fluxo atualizando, e caixa-branca no z-score de cada KPI registrada em docs/SLO.md, chamado só para sintoma visível ou causa iminente nomeada. ESP-11 N/A, sem conta, cadastro ou recuperação de acesso em qualquer rota. ESP-12 PASSA pelo padrão TypeScript em docs/CODIFICACAO-SEGURA.md cobrado pelo ESLint versionado. ESP-13 N/A, pois número simulado de empresa inexistente não é dado pessoal e não há operador. ESP-14 PASSA no MC/DC de detectAnomaly em tests/a200-especialistas.test.ts: histórico curto, valor calmo e valor extremo mostram cada condição do alerta decidindo sozinha.

## ESP-15 a ESP-21 (2027-01-01)

| Disciplina | Veredito |
|---|---|
| ESP-15 performance | N/A |
| ESP-16 acessibilidade | PASSA |
| ESP-17 código limpo | PASSA |
| ESP-18 documentação e DX | PASSA |
| ESP-19 release e supply chain | PASSA |
| ESP-20 observabilidade | PASSA |
| ESP-21 dados, ML e IA | N/A |

Performance, ESP-15, N/A: nenhum img de conteúdo na torre; o único img encontrado é payload adversarial dentro de teste de filtro, e raster de verdade é ícone e baseline visual, fora da página.

Acessibilidade, ESP-16, PASSA conferida: vista única da torre de controle com título descritivo próprio; filtro de região, tipo e pausa do feed são controles da mesma tela, não vistas novas, e nenhum número simulado entra no título.

Código limpo, ESP-17, PASSA aplicada: check-links declara o arquivo ilegível pulado; as capturas do console-check e do topo em iframe já carregavam justificativa no lugar e foram relidas uma a uma.

Documentação, ESP-18, PASSA aplicada: .env.example novo com CHROME_PATH, ESP14_ROOT, FUZZ_RUNS e CI levantados do código; o .gitignore não protegia ambiente e passou a proteger .env e variantes com exceção do exemplo.

Supply chain, ESP-19, PASSA conferida: dependency review em pull request com fail-on-severity high e action fixada por SHA completo no ci.yml.

Observabilidade, ESP-20, PASSA aplicada: critério de chamado próprio da simulação no SLO, tela congelada ou número fictício parecendo real, com providência imediata e impacto visível, antes de chamar alguém.

Dados e IA, ESP-21, N/A: a operação é gerador simulado com semente e regra de anomalia determinística; busca sem treino, inferência, embedding ou biblioteca de modelo, logo sem esquema de dados de modelo.
