# Teste Adversário — radar-vivo (2026-12-08)

> Antes de cada release, um teste adversário tenta QUEBRAR o sistema
> (baseline A21). Vetores tentados, resultado de cada um e correções.
> Os vetores automatizados vivem em `tests/filters.test.ts` (24 testes)
> e em `tests/property.test.ts` (fuzzing com fast-check — strings
> arbitrárias nos parsers de filtro e valores arbitrários nas funções
> puras); rodam em todo `npm test`.

## Superfície de ataque (real, deste projeto)

O radar-vivo é um site estático sem servidor, sem login, sem dado
pessoal e sem persistência em nuvem. A superfície real é:

1. **O DOM** — os `<select>` de velocidade/região/tipo devolvem o
   valor que está no DOM, e o DOM pode ser forjado via DevTools.
2. **O texto renderizado** — as mensagens dos eventos chegam à tela;
   se algum texto fosse renderizado como HTML, seria XSS.
3. **A cadeia de suprimentos** — npm (three, echarts, react), Actions
   do CI e o deploy no GitHub Pages.
4. **A simulação** — estado errado mostra a operação errada; um valor
   fora de faixa (NaN, infinito, -0) não pode travar o relógio nem
   quebrar o painel.

## Vetores automatizados — filtros forjados (todos caem no padrão seguro)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 1 | Velocidade `abc` | Cai em 1x — `parseSpeed` só aceita 0.5/1/2/4 |
| 2 | Velocidade `0` | Cai em 1x — o relógio não congela (2000/0 = Infinity, bloqueado) |
| 3 | Velocidade `-1` | Cai em 1x |
| 4 | Velocidade `9999` | Cai em 1x |
| 5 | Velocidade `NaN` | Cai em 1x — o intervalo nunca vira NaN/0 |
| 6 | Velocidade `Infinity` | Cai em 1x |
| 7 | Velocidade `''` (vazia) | Cai em 1x |
| 8 | Velocidade `<script>alert(1)</script>` | Cai em 1x |
| 9 | Velocidade `1; DROP TABLE filtros` (injeção) | Cai em 1x |
| 10 | Velocidade forjada nunca produz NaN, 0 ou Infinity em `2000 / velocidade` | Verificado — delay sempre finito e > 0 |
| 11 | Região `xx` (inexistente) | Cai em `todas` — o feed não esvazia |
| 12 | Região `<script>alert(1)</script>` | Cai em `todas` |
| 13 | Região `../../etc/passwd` (traversal) | Cai em `todas` |
| 14 | Região `SP` (maiúscula — case diferente) | Cai em `todas` (a lista é case-sensitive) |
| 15 | Região `''` (vazia) | Cai em `todas` |
| 16 | Região `todas OR 1=1` (injeção) | Cai em `todas` |
| 17 | Tipo `xx` (inexistente) | Cai em `todos` |
| 18 | Tipo `<img onerror=alert(1)>` | Cai em `todos` |
| 19 | Tipo `DELETE` | Cai em `todos` |
| 20 | Tipo `''` (vazio) | Cai em `todos` |
| 21 | Tipo `PEDIDO` (maiúsculo) | Cai em `todos` |
| 22 | Regiões reais (`sp`, `manaus`, `todas`) passam intactas | Verificado |
| 23 | Tipos reais (`falha`, `recuperacao`, `todos`) passam intactos | Verificado |
| 24 | Velocidades reais (`0.5`, `1`, `2`, `4`) passam intactas | Verificado |

## Vetores automatizados — fuzzing de propriedade (fast-check, semente fixa 20261208)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 25 | `parseSpeed` com string arbitrária (200 casos) | Sempre devolve 0.5/1/2/4, nunca 0, NaN ou Infinity |
| 26 | `parseRegionFilter` com string arbitrária (200 casos) | Sempre região conhecida ou `todas` |
| 27 | `parseTypeFilter` com string arbitrária (200 casos) | Sempre tipo conhecido ou `todos` |
| 28 | `sanitizeText` com string arbitrária (200 casos) | Nunca deixa `< > " ' &` nem caractere de controle; respeita o teto; idempotente |
| 29 | `clamp` com valores arbitrários (200 casos) | Nunca sai de [min, max]; NaN vira fallback; idempotente |
| 30 | `formatBRL` com valores arbitrários (200 casos) | Sempre `R$ …` (ou `-R$ …` se negativo); nunca NaN/Infinity na saída |
| 31 | `formatClock` com segundos arbitrários (200 casos) | Sempre `HH:MM:SS` válido (00–23:59:59) |
| 32 | `zScore`/`zToScore`/`scoreToLevel` com séries arbitrárias | Score sempre em [0, 100]; série constante nunca gera anomalia; limiares 60/80 respeitados |
| 33 | `radarScores` com entradas extremas (±1e6) | Todo eixo em [0, 100] inteiro |
| 34 | `tick` por 50 ticks seguidos (50 sementes) | KPIs sempre em [min, max]; histórico ≤ 60; eventos ≤ 120; anomalias ≤ 8; mensagens higienizadas; estado de entrada nunca mutado |
| 35 | `tick` determinístico (200 sementes) | Mesmo estado gera o mesmo próximo estado |
| 36 | `createRng`/`range`/`intRange`/`pick`/`gaussian` | Saídas sempre nos intervalos declarados; mesma semente, mesma sequência |

## Achado real do fuzzing — corrigido NA MESMA passada (regra 23)

1. **`formatBRL(-0)` renderizava `-R$ 0`.** O `Math.round(-0)` devolve
   `-0` e o `Intl.NumberFormat` pt-BR coloca o sinal antes do símbolo.
   Um KPI que zerasse por baixo mostraria "-R$ 0" no painel — valor
   com sinal espúrio. **CORRIGIDO:** `formatBRL` normaliza `-0` para
   `0` antes de formatar (`src/lib/format.ts`). Regressão coberta por
   teste unitário (`tests/format.test.ts`: `-0` e `-0.4` → `R$ 0`) e
   pela propriedade do vetor 30 (todo valor que arredonda para 0 sai
   como `R$ 0`, sem sinal). Re-verificado: suíte completa verde.

## Vetores manuais (verificação desta release)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 37 | XSS via texto da simulação | Bloqueado — React escapa por padrão; `sanitizeText` remove `<>\"'&` como segunda barreira; nenhum `dangerouslySetInnerHTML` nem `eval` no código |
| 38 | Erro expõe detalhe interno? | Não — não há servidor nem resposta de erro; o painel degrada com fallback (ex.: WebGL indisponível mostra mensagem e o resto funciona) |
| 39 | WebGL indisponível / quebrado | Tratado — sonda no primeiro render; erro de criação do renderer nunca quebra a página |
| 40 | Dependência externa em runtime (CDN sem SRI)? | Não existe — tudo é empacotado via npm; CSP via `<meta>` (`default-src 'self'`); nenhuma dependência externa |
| 41 | Entrada inconsistente (dado ausente/nulo/malformado) | Tratado — `clamp` com fallback, `sanitizeText` com não-string → `''`, parsers fail-closed (baseline A10) |

## Console — A39 (verificação real em headless, 08/12/2026)

Leitura real do console com o navegador headless (build servido
localmente em `http://127.0.0.1:8902/radar-vivo/`, `--enable-logging=stderr`,
`--virtual-time-budget=20000` — o app monta e os ticks rodam):

| Momento | Mensagens no console |
| ------- | -------------------- |
| ANTES da correção | **1** — `The Content Security Policy directive 'frame-ancestors' is ignored when delivered via a <meta> element.` (informativa; a proteção estava declarada mas não estava em efeito) |
| DEPOIS da correção | **0** — nenhuma mensagem de erro, warning, info ou log; app montado (KPI "Pedidos / min" e "SIMULADO" presentes no DOM) |

Correção aplicada na mesma passada (regra 23): `frame-ancestors`
removido da meta CSP (`index.html`) + frame-buster em JS como
primeiras linhas de `src/main.tsx` (nunca `<script>` inline — a CSP
tem `script-src 'self'`). Teste de framing: página-harness com
`<iframe src="/radar-vivo/">` — o topo navegou para o app (buster
funcionou) com **0 mensagens** no console. Detalhes no THREAT-MODEL,
item 1.

## Vetores NÃO tentados nesta release (limitação registrada)

- Teste de carga / DoS: o site é estático no GitHub Pages (a
  infra do GitHub absorve a carga); não há servidor próprio para
  derrubar.
- Bypass de autenticação/autorização: não existe login nem sessão
  neste projeto — nada a burlar.

## Conclusão

**96/96 testes passam** (72 unitários + 23 de propriedade + 1 de
regressão do achado do fuzzing). Nenhum vetor burlado: todo valor
forjado cai no padrão seguro (fail-closed), todo texto renderizado é
escapado/higienizado, e a simulação preserva os invariantes por 50
ticks em qualquer semente.
