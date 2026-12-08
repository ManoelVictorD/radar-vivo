# Modelo de ameaça — radar-vivo

> Método: ativos → atacantes → controles. Revisar a cada mudança de escopo.

## Ativos (o que precisa de proteção)

| Ativo | Valor | Onde vive |
|---|---|---|
| Integridade da simulação (estado, KPIs, detecção de anomalia) | Alto — estado errado mostra a operação errada | `src/lib/simulation.ts`, `anomaly.ts` (funções puras, testadas — 48 testes) |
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
| Cálculo | Motor puro e determinístico por semente; 72 testes automatizados, incluindo limites de KPI, teto de histórico/eventos, invariantes de região e validação fail-closed dos filtros (`src/lib/filters.ts` — velocidade/região/tipo forjados caem no padrão seguro) |
| Entrada | Controles de lista fechada (pausa, velocidade, filtros) com validação fail-closed no código — `parseSpeed`/`parseRegionFilter`/`parseTypeFilter` só aceitam valores da lista permitida, resto cai no padrão (1x / todas / todos); mensagens da simulação nascem de templates internos e passam por `sanitizeText`; sem `eval`, sem `dangerouslySetInnerHTML` |
| Navegador | CSP via `<meta>`; React escapa texto por padrão; nenhuma dependência externa em runtime (tudo empacotado via npm — sem CDN, sem SRI pendente) |
| Dependências | Lockfile versionado; Dependabot (npm + Actions); `npm audit --audit-level=high` no CI (bloqueante); Trivy (HIGH/CRITICAL) no CI; Semgrep (SAST) no CI; ESLint + typecheck no CI |
| Segredos | Nenhum segredo existe no projeto; Gitleaks com varredura de histórico completo no CI (bloqueante) |
| Pipeline | CI com checkout de profundidade total (para o Gitleaks); Actions fixadas por SHA + `actions.lock`; deploy do Pages só via workflow com permissão mínima |
| Privacidade | Sem analytics, sem rastreador; nada sai do navegador |
| Dados | Dados sintéticos documentados (semente determinística; "SIMULADO" no topo da tela, no rodapé e no README); a v2 (dados ao vivo) vai rotular o que é simulado e o que é real |
| Acessibilidade | Todo 3D tem equivalente legível (legenda, lista, feed em texto); foco visível; `prefers-reduced-motion` respeitado; `lang="pt-BR"` |

## Riscos aceitos (registrados, não ignorados)

1. **CSP via `<meta>` não aplica `frame-ancestors`.** O GitHub Pages não
   permite headers próprios; a diretiva `frame-ancestors 'none'` na meta
   é ignorada pelo navegador (aviso no console: "ignored when delivered
   via a \<meta\> element"). O restante da CSP (default/script/style/img)
   continua valendo. Mitigação: o site não tem conteúdo sensível nem
   sessão — o risco de clickjacking aqui é exibir o painel dentro de um
   iframe de terceiro, sem dado a roubar. Revisita: se o projeto ganhar
   backend próprio, migrar a CSP para header.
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
   48/48 testes passam; o teste headless refeito mostra "Nenhuma
   anomalia ativa" no início. Teste de regressão em
   `tests/simulation.test.ts` ("histórico inicial tem variação
   realista").
