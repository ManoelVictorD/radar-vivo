# Modelo de ameaça — radar-vivo

> Método: ativos → atacantes → controles. Revisar a cada mudança de escopo.

## Ativos (o que precisa de proteção)

| Ativo | Valor | Onde vive |
|---|---|---|
| Integridade da simulação (estado, KPIs, detecção de anomalia) | Alto — estado errado mostra a operação errada | `src/lib/simulation.ts`, `anomaly.ts` (funções puras, testadas — 96 testes: 72 unitários + 23 de propriedade + 1 de regressão) |
| Código e pipeline (repo, CI, Pages) | Médio — adulteração no deploy atinge todos os visitantes | GitHub (repo, Actions, Pages) |
| Disponibilidade do painel | Médio — é a vitrine do projeto | GitHub Pages (estático, sem servidor próprio) |

## O que NÃO existe aqui (e por quê isso é um controle)

Não há servidor, conta, login, senha, pagamento, dado pessoal real nem
persistência em nuvem. Não há segredo no código, no log ou no histórico.
Os dados são simulados localmente no navegador. Essa ausência é
deliberada: a maior parte das superfícies de ataque de um SaaS comum
simplesmente não existe neste projeto.

## Atacantes e cenários

| Atacante / cenário | Como atacaria | Probabilidade | Impacto |
|---|---|---|---|
| Simulação confundida com operação real (não é ataque) | Tratar os dados sintéticos como se fossem a operação real de uma empresa | Média | Alto (decisão baseada em dado fictício) |
| Dependência comprometida (supply chain) | Código malicioso num pacote npm (three, echarts e react são pacotes grandes) | Baixa–média | Alto |
| Adulteração do deploy (Pages/Actions) | Commit malicioso ou Action comprometida | Baixa | Alto |
| Valor forjado nos filtros (DOM) | Injetar `<option>` com valor fora da lista (ex.: velocidade `abc`/`0`/`9999`, região ou tipo inexistentes) via DevTools — velocidade NaN travava o relógio em intervalo 0 e região inválida esvaziava o feed | Baixa (exige acesso local ao DOM; o dano é no próprio navegador) | Baixo (trava/auto-DoS local do painel) |
| XSS via texto da simulação | Texto renderizado como HTML sem escapar | Baixa (React escapa por padrão; `sanitizeText` remove `<>\"'&`) | Médio |
| WebGL indisponível / quebrado | Navegador sem WebGL ou driver com falha | Média (headless, VM sem GPU) | Baixo (fallback com mensagem; resto do painel funciona) |

## Controles

| Camada | Controle |
|---|---|
| Cálculo | Motor puro e determinístico por semente; 96 testes automatizados (72 unitários + 23 de propriedade com fast-check, semente fixa + 1 de regressão), incluindo limites de KPI, teto de histórico/eventos, invariantes de região e validação fail-closed dos filtros (`src/lib/filters.ts` — velocidade/região/tipo forjados caem no padrão seguro) |
| Entrada | Controles de lista fechada (pausa, velocidade, filtros) com validação fail-closed no código — `parseSpeed`/`parseRegionFilter`/`parseTypeFilter` só aceitam valores da lista permitida, resto cai no padrão (1x / todas / todos); mensagens da simulação nascem de templates internos e passam por `sanitizeText`; sem `eval`, sem `dangerouslySetInnerHTML` |
| Navegador | CSP via `<meta>` (sem `frame-ancestors` — diretiva só por header; ver item 1); frame-buster em `src/main.tsx` como compensação anti-framing; React escapa texto por padrão; nenhuma dependência externa em runtime (tudo empacotado via npm — sem CDN, sem SRI pendente); console TOTALMENTE silencioso (A39 — 0 mensagens, verificado por leitura real em headless e com gate no CI, job `console`) |
| Dependências | Lockfile versionado; Dependabot (npm + Actions); `npm audit --audit-level=high` no CI (bloqueante); Trivy (HIGH/CRITICAL) no CI; Semgrep (SAST) no CI; ESLint + typecheck no CI |
| Segredos | Nenhum segredo existe no projeto; Gitleaks com varredura de histórico completo no CI (bloqueante) |
| Pipeline | CI com checkout de profundidade total (para o Gitleaks); Actions fixadas por SHA + `actions.lock`; deploy do Pages só via workflow com permissão mínima |
| Disponibilidade | Monitoramento de uptime (`.github/workflows/uptime.yml`, A28): check horário do site (200 + marcador "Radar-vivo") e do bundle JS do build; falha abre issue de alerta (uma por vez) |
| Privacidade | Sem analytics, sem rastreador; nada sai do navegador |
| Dados | Dados sintéticos documentados (semente determinística; "SIMULADO" no topo da tela, no rodapé e no README); a v2 (dados ao vivo) vai rotular o que é simulado e o que é real |
| Teste adversário | `docs/TESTE-ADVERSARIO.md` (A21): 41 vetores documentados — 24 de filtros forjados + 12 de fuzzing de propriedade + 5 manuais; nenhum burlado |
| Resposta a incidente | `docs/INCIDENT-RESPONSE.md` (A26): quem age, contenção por cenário, prazos (crítico 24 h), comunicação e post-mortem |
| Acessibilidade | Todo 3D tem equivalente legível (legenda, lista, feed em texto); foco visível; `prefers-reduced-motion` respeitado; `lang="pt-BR"` |

## Riscos aceitos (registrados, não ignorados)

1. **CSP via `<meta>` não aplica `frame-ancestors` — RESOLVIDO (A39, 08/12/2026).**
   O GitHub Pages não permite headers próprios; a diretiva
   `frame-ancestors 'none'` na meta era ignorada pelo navegador (aviso
   no console: "ignored when delivered via a \<meta\> element") — a
   proteção estava declarada mas NÃO estava em efeito, e o console
   exibia 1 mensagem informativa. **CORRIGIDO:** `frame-ancestors`
   REMOVIDO da meta CSP (`index.html`) e a proteção foi compensada de
   verdade com um frame-buster em JS — primeiras linhas de
   `src/main.tsx` (nunca `<script>` inline: a CSP tem
   `script-src 'self'` e o inline seria bloqueado): se a página estiver
   num iframe, ela sai dele e assume o topo (`window.top.location =
   window.self.location`, com try/catch para iframe sandboxed sem
   `allow-top-navigation`, sem gerar erro no console). **Verificado:**
   leitura real do console em headless (build servido localmente):
   ANTES = 1 mensagem (frame-ancestors); DEPOIS = 0 mensagens, app
   montado; teste de framing (página-harness com iframe): o topo
   navegou para o app (buster funcionou) com 0 mensagens no console.
   **Trava permanente (08/12/2026):** o job `console` do CI
   (`Console silencioso (A39)`) roda `scripts/console-check.mjs` a
   cada push/PR: sobe o build com `vite preview`, abre no Chrome
   pré-instalado do runner pilotado via CDP (WebSocket nativo do Node
   24, sem dependência nova — o `npm install playwright` travou o
   sankey-vivo num check de segurança do sistema) e FALHA se houver
   qualquer mensagem no console (console API, exceção ou entrada do
   domínio Log, que inclui o aviso de diretiva CSP ignorada via
   `<meta>`). A verificação manual virou gate automático e o job é
   contexto exigido na proteção do `main`. **Primeira execução do job
   (08/12/2026) pegou um bug real:** o site não tinha favicon e todo
   navegador pedia `/favicon.ico`, recebia 404 e registrava erro no
   console — corrigido com `public/favicon.svg` + `<link rel="icon">`
   no `index.html` (o Vite rebasa para `/radar-vivo/favicon.svg` no
   build). **Exclusão estreita documentada:** o runner não tem GPU e
   o Chrome cai no SwiftShader, que emite avisos de renderização
   (`software WebGL`, `GL Driver Message`) para qualquer página com
   WebGL — nenhuma mudança no site os elimina e num navegador com GPU
   eles nem existem. O script ignora SÓ entradas do domínio Log com
   source `rendering` e esses textos, listando-as no log; todo o
   resto continua falhando.
   O restante da CSP (default/script/style/img) continua valendo.
   Risco residual: iframe sandboxed sem `allow-top-navigation` impede
   a saída — o site não tem login nem ação que mude estado, então o
   pior caso é exibição embutida sem dado a roubar.
2. **`style-src 'unsafe-inline'` na CSP.** O ECharts aplica estilos inline
   no contêiner do gráfico; sem `'unsafe-inline'`, os gráficos não
   renderizam. Nenhum dado de usuário passa por esses estilos (só
   dimensões/posições geradas pela biblioteca). Revisita: avaliar
   nonce/hash por build futuro.
3. **`npm audit` local com timeout no endpoint do registry nesta VM.**
   Limitação do ambiente, não do projeto: o endpoint
   `/-/npm/v1/security/advisories/bulk` retornou timeout/erro em todas
   as tentativas locais em 08/12/2026 (a sessão do comando chegou a
   desaparecer com as trocas de VM). **Checagem alternativa aplicada:**
   consulta à OSV API (https://osv.dev, pública) com os 275 pacotes do
   `package-lock.json` — **nenhuma vulnerabilidade HIGH/CRITICAL**
   encontrada (script em `~/workspace/osv-check.py`, fora do repo).
   **Verificação autoritativa:** o job `audit` do CI no GitHub
   (`npm audit --audit-level=high`, bloqueante) — se ele falhar no CI,
   o merge/deploy é barrado. Gatilho de revisita: próxima auditoria
   mensal ou qualquer PR do Dependabot. Prazo: contínuo.
4. **Trivy/Semgrep só cobrem vulnerabilidades conhecidas.** Zero-day em
   dependência não é detectado. Mitigação: Dependabot contínuo; three,
   echarts e react são dependências grandes e auditadas pela comunidade.
5. **O globo 3D depende de WebGL.** Sem ele, o painel mostra fallback com
   mensagem e todo o resto continua. Mitigação: sonda de WebGL no
   primeiro render; erro de criação do renderer nunca quebra a página.
6. **Falso positivo de anomalia no início da sessão (corrigido, não
   aceito).** O histórico inicial com 12 valores idênticos deixava o
   desvio-padrão perto de zero e qualquer tick gerava z-score explosivo
   ("crítica" nos primeiros segundos, visto no teste headless de
   08/12/2026). **CORRIGIDO:** o histórico inicial nasce com variação
   realista (±5% da amplitude, semente determinística) e o detalhe da
   anomalia descreve a direção pelo sinal do z-score. Verificado:
   96/96 testes passam; o teste headless refeito mostra "Nenhuma
   anomalia ativa" no início. Teste de regressão em
   `tests/simulation.test.ts` ("histórico inicial tem variação
   realista").
7. **Vitest 5 — migração da configuração (corrigido, 08/12/2026).** O
   Vitest 5 removeu a chave `test` do `defineConfig` do Vite (a
   ampliação de tipos do `UserConfig` foi retirada): o `typecheck`
   quebrava com `TS2769: 'test' does not exist in type
   'UserConfigExport'` e a PR #10 do Dependabot (vitest 3.2.7→5.1.2)
   ficava com o CI vermelho. **CORRIGIDO:** a configuração de teste
   foi movida para um `vitest.config.ts` próprio (`defineConfig` de
   `vitest/config`) e o `vite.config.ts` ficou só com a configuração
   do Vite; o bump para vitest 5.1.2 (que fecha os 3 alertas do
   Dependabot: GHSA-82fw e GHSA-qxg6 em `vitest`/`@vitest/mocker`)
   foi feito manualmente no mesmo commit. Verificado localmente:
   `typecheck` limpo e testes passando.
8. **`formatBRL(-0)` renderizava "-R$ 0" (corrigido, 08/12/2026).**
   Achado pelo teste de propriedade (fast-check, `tests/property.test.ts`):
   `Math.round(-0)` devolve `-0` e o `Intl.NumberFormat` pt-BR coloca
   o sinal antes do símbolo. **CORRIGIDO:** `formatBRL` normaliza
   `-0` para `0` antes de formatar (`src/lib/format.ts`). Regressão
   coberta por teste unitário (`tests/format.test.ts`) e pela
   propriedade. Verificado: 96/96 testes passam.
9. **Monitoramento de uptime + docs A21/A26 (08/12/2026).** O repo não
   tinha monitoramento (A28) nem os documentos de teste adversário
   (A21) e resposta a incidente (A26). **APLICADO:** workflow
   `.github/workflows/uptime.yml` (check horário do Pages + bundle,
   issue de alerta automática, sem Action de terceiros — entrada de
   lista vazia no `actions.lock`, obrigatória para o `--verify` passar), `docs/TESTE-ADVERSARIO.md`
   (41 vetores, nenhum burlado) e `docs/INCIDENT-RESPONSE.md`
   (quem/contenção/prazos/comunicação/post-mortem). **Correção na
   mesma passada (regra 23):** o primeiro push (11e3d67) deixou o CI
   vermelho no job `Verificar actions.lock` — o `gh actions-lock
   --verify` exige entrada no lockfile para TODO workflow, inclusive
   o uptime.yml, que não usa nenhuma Action. **CORRIGIDO:** entrada
   `'.github/workflows/uptime.yml': []` no `actions.lock` (lista vazia,
   formato idêntico ao gerado pelo `gh actions-lock`). Verificação do
   workflow: disparo manual após o push + checagem do run; re-verificado
   no CI do commit de correção.

## Disposições do OSSF Scorecard (alertas de maturidade, não de vulnerabilidade)

Os alertas abaixo são do Scorecard e medem **maturidade de processo**,
não vulnerabilidades no código. Estão documentados aqui com o motivo,
não ignorados:

- **SASTID (falso positivo):** o SAST (Semgrep) roda no CI em todo push
  e o relatório SARIF é enviado ao code scanning — mas o Scorecard só
  detecta SAST quando há um PR merged, e este repo só recebe push
  direto do dono. O controle existe; a detecção é que não o enxerga.
- **CodeReviewID:** não há processo de revisão por PR — o repo é
  individual e os pushes são diretos do dono. Não é um defeito de
  segurança do código; é uma decisão de fluxo documentada.
- **MaintainedID:** o repo foi criado em 07/12/2026 (1 dia na auditoria
  de 08/12) — o Scorecard exige 90 dias de histórico. Desaparece com o
  tempo; não há ação a tomar.
- **FuzzingID:** coberto por testes de propriedade com fast-check
  (`tests/property.test.ts`, 23 propriedades, semente fixa 20261208):
  fuzzing de strings arbitrárias nos parsers fail-closed, de valores
  arbitrários nas funções de formatação/anomalia e de sementes
  arbitrárias no motor de simulação (invariantes por 50 ticks). Não
  há integração com OSS-Fuzz — não aplicável a um painel estático de
  simulação; a cobertura é feita pelos testes de propriedade e pelo
  teste adversário (`docs/TESTE-ADVERSARIO.md`).
- **CIIBestPracticesID:** o projeto não tem o selo de melhores práticas
  da OpenSSF (CII). Pode ser buscado no futuro; não bloqueia nada.
- **PinnedDependenciesID — `pipCommand` (resolvido, 08/12/2026):** o
  workflow não tem mais nenhum comando `pip install` — o Semgrep é
  instalado só via `pipx install semgrep==1.188.0` (pin de versão) e o
  fallback `pip install` foi removido do `ci.yml`. Sem comando pip, o
  sub-item não se aplica e o alerta do Scorecard fechou. (O porquê de
  não usar `requirements.txt` com hash: o semgrep 1.188.0, o mais
  recente, exige `mcp==1.29.0` exato, e fixar esse hash criaria um
  alerta HIGH do Dependabot — GHSA-qx49, corrigido só no mcp 1.30.0.
  Não foi usado arquivo `requirements.txt` com hash neste repo.)
- **VulnerabilitiesID:** reflete os alertas do Dependabot — zerado com
  o bump do vitest para 5.1.2 (item 7 acima); se um novo alerta surgir,
  o Dependabot abre PR e a correção segue a regra 23.

## A5 — secret scanning avançado (indisponível na conta pessoal)

Os controles `secret_scanning_non_provider_patterns` e
`secret_scanning_validity_checks` (baseline A5) **não existem para
este repositório**: o GitHub só os oferece para repositórios de
**organização** no plano Team com Secret Protection. Verificado em
08/12/2026 por API (PATCH sem efeito) e pela interface web — as opções
não aparecem nas configurações do repositório, porque a conta é
pessoal. **Compensação vigente:** o Gitleaks roda no CI com varredura
de histórico completo e cobre segredos genéricos (o que os padrões
não-provedores cobririam); o secret scanning e o push protection do
GitHub estão ativos. Ligar esses dois controles exigiria transferir o
repositório para uma organização no GitHub Team (plano pago) — decisão
do Manoel, não tomada aqui.

## Canary token (A49)

- **Status: PLANTADA 11/12/2026.** URL: https://canarytokens.com/static/4v6rwg0ckl5ci7qgo49u3p4yq/submit.aspx — alerta para victorduarterabelo@gmail.com (tipo URL, nunca credencial).
- **Como foi plantada:** token do tipo URL gerado em canarytokens.org em 11/12/2026, com o memo `radar-vivo-readme`; URL colada no README (seção Segurança) e registrada aqui.
- **Gatilho de revisita:** se o alerta não chegar num teste de disparo, revisar o token no canarytokens.org.
- **NUNCA plantar canary do tipo credencial** (chave falsa): ela tripularia o A1 (Gitleaks) e enfraqueceria a detecção de segredos reais.

- **A46 (fuzzing):** N/A registrado na auditoria integral de 13/12/2026 — dashboard de dado público embarcado; testes de propriedade com fast-check já rodam no CI (`npm test`), sem parser de entrada externa. Se entrar parser de arquivo, descompactação ou API com dado externo, o fuzzing em CI vira obrigatório na mesma passada.

## Cobertura por catálogo de ameaças (A57–A64) — 13/12/2026

Fechamento da auditoria integral: cobertura declarada **por catálogo e por
superfície**, nunca absoluta. Catálogos: OWASP Top10 2025/ASVS 5/API 2023/
LLM+Agentic 2026/MCP, MITRE ATT&CK/ATLAS, CWE Top25 2025, NIST CSF2/SSDF/
AI RMF, CIS v8.1, CISA KEV, STRIDE/LINDDUN, SLSA v1.2, LGPD/ANPD.
Superfície deste repo: web.
Nível ASVS (A58): L1 aplicável (estático/sem login). Achado mapeia ASVS+OWASP+CWE.
Evidência automatizada presente: Gitleaks+TruffleHog `--results=verified,unknown` (action injeta `--fail`; repetir a flag quebra o CLI — provado em log 13/12); SBOM CycloneDX em CI; ZAP baseline agendado; uptime horário Pages (A28); console silencioso A39 em CI.
KEV∩inventário (A60): catálogo CISA KEV 2026.12.11 (11/12/2026) × alertas
Dependabot abertos = **0 matches** em 13/12/2026 (alertas abertos: 0).
SLSA (A61): sem release pública binária: N/A registrado (A61); SBOM em CI cobre o inventário. LLM/agente (A59): sem LLM/agente/MCP neste repo: linhas 14–17/36–37 N/A por superfície (A59).
Humano (A63): callback em número conhecido + dupla aprovação para mudança
sensível; voz/vídeo/rosto não autenticam. Resposta (A64): plano em
`INCIDENT-RESPONSE.md`; tabletop simulado registrado em 13/12/2026,
próximo trimestral até 2027-03-13; restore drill onde houver dados
persistentes (ver exceções/gatilhos neste documento, se houver).
Toda vulnerabilidade, ainda que improvável, entra na matriz ou é N/A por
superfície inexistente — probabilidade baixa nunca exclui ameaça.

| # | Ameaça (catálogo) | Aplicação | Prevenção/detecção/teste/evidência ou motivo do N/A |
|---|---|---|---|
| 1 | Broken Access Control/IDOR/BOLA | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 2 | Misconfiguration/headers/CSP | aplicável | controles da baseline + evidência em CI (ver acima) |
| 3 | Supply chain/pacote malicioso | aplicável | controles da baseline + evidência em CI (ver acima) |
| 4 | Injection | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 5 | XSS | aplicável | controles da baseline + evidência em CI (ver acima) |
| 6 | SSRF | N/A | superfície inexistente neste repo (backend/mcp) — nunca por improbabilidade |
| 7 | Auth quebrada/credential stuffing | N/A | superfície inexistente neste repo (auth) — nunca por improbabilidade |
| 8 | Phishing/deepfake IA (humano) | aplicável | controles da baseline + evidência em CI (ver acima) |
| 9 | Segredo vazado | aplicável | controles da baseline + evidência em CI (ver acima) |
| 10 | Crypto fraca/JWT | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 11 | Desserialização/upload/path traversal | N/A | superfície inexistente neste repo (backend/desktop/mcp) — nunca por improbabilidade |
| 12 | XXE/zip-slip | N/A | superfície inexistente neste repo (backend/desktop) — nunca por improbabilidade |
| 13 | Rate limit/custo/DoS | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 14 | Prompt injection | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 15 | Excessive agency/tool misuse MCP | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 16 | Tool poisoning/memória/RAG | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 17 | Vazamento prompt/PII em LLM | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 18 | Modelo ML malicioso/pickle | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 19 | CI/CD poisoning/PPE | aplicável | controles da baseline + evidência em CI (ver acima) |
| 20 | Conta bot/GitHub roubada | aplicável | controles da baseline + evidência em CI (ver acima) |
| 21 | KEV sem patch | aplicável | controles da baseline + evidência em CI (ver acima) |
| 22 | Container/K8s privilegiado | N/A | superfície inexistente neste repo (docker/k8s) — nunca por improbabilidade |
| 23 | Cloud IAM/rede exposta | N/A | superfície inexistente neste repo (cloud/k8s) — nunca por improbabilidade |
| 24 | IoT credencial/OTA/debug | N/A | superfície inexistente neste repo (iot) — nunca por improbabilidade |
| 25 | Mobile storage/pinning | N/A | superfície inexistente neste repo (mobile) — nunca por improbabilidade |
| 26 | Desktop auto-update/segredo binário | N/A | superfície inexistente neste repo (desktop) — nunca por improbabilidade |
| 27 | Insider/offboarding | aplicável | controles da baseline + evidência em CI (ver acima) |
| 28 | Físico: tela/dispositivo | aplicável | controles da baseline + evidência em CI (ver acima) |
| 29 | Privacidade/LGPD/RIPD | N/A | superfície inexistente neste repo (auth/backend/dados) — nunca por improbabilidade |
| 30 | Webhook replay/pagamento | N/A | superfície inexistente neste repo (pagamento) — nunca por improbabilidade |
| 31 | Race/TOCTOU | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 32 | DNS takeover/email spoof | aplicável | controles da baseline + evidência em CI (ver acima) |
| 33 | Localhost/dev server exposto | aplicável | controles da baseline + evidência em CI (ver acima) |
| 34 | Extensão editor/navegador maliciosa | aplicável | controles da baseline + evidência em CI (ver acima) |
| 35 | Malware que chama LLM/agente atacante | aplicável | controles da baseline + evidência em CI (ver acima) |
| 36 | Data poisoning/backdoor | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 37 | Roubo de modelo/inferência | N/A | superfície inexistente neste repo (ia) — nunca por improbabilidade |
| 38 | Backup/ransomware/restore | N/A | superfície inexistente neste repo (backend/dados) — nunca por improbabilidade |
| 39 | Log forjado/ausente | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 40 | Licença/acessibilidade/performance | aplicável | controles da baseline + evidência em CI (ver acima) |
