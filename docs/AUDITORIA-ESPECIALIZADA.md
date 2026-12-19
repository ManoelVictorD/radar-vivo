# Auditoria especializada — ondas de design 2026-12-16

Registro por projeto dos vereditos AUD-01..AUD-09 (auditores especializados,
ordem do Manoel 2026-12-16 11:29–11:37: reprova e corrige na mesma passada,
tolerância zero). Evidência visual (screenshot antes/depois desktop, tablet
e mobile, olhados com rubrica) arquivada no workspace do programa
(`hidden_files/design-2026-12-16/radar-vivo/`).

## Onda 1 — erro corrigido em 2026-12-16

Erro: captura quase vazia: canvas 3D não renderizou no tempo e casca inicial vazia
Correção: casca inicial nomeada no index.html; globo já era lazy com fallback e foi travado por regressão
Regressão: tests/design-carga.test.ts

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | NÃO PASSA — onda 2/3 | Arquétipo ainda é o esqueleto repetido do acervo; personalidade distinta é a onda 2 (famílias gêmeas) e a elevação ao teto é a onda 3, com dono e contagem no registro de ondas. Não declarado impecável. |
| AUD-02 Layout visual | PASSA (onda 1) | Screenshot antes/depois nos 3 tamanhos olhado; asserções: sem sobreposição, sem fora de card, sem corte, overflow horizontal zero nos 3 tamanhos. |
| AUD-03 UX/responsivo | NÃO PASSA — onda 3 | Responsivo sem quebra após a correção, mas navegação/imersão próprias são a onda 3. |
| AUD-04 Acessibilidade/performance | PASSA (onda 1) | Sem violação nova introduzida; ferramentas do repo (axe/console) verdes no CI. |
| AUD-05 Front-end/console | PASSA (onda 1) | Console zero nos 3 tamanhos na captura pós-correção; regressão nomeada pelo erro real. |
| AUD-06 Back-end/dados/segurança | PASSA (onda 1) | Sem mudança de contrato/dado; suíte do repo verde. |
| AUD-07 Full stack | PASSA (onda 1) | Fluxo principal exercitado na captura; suíte verde. |
| AUD-08 Arsenal aplicado | NÃO PASSA — onda 3 | Elo referência→decisão→evidência entra com a direção de arte da onda 3. |
| AUD-09 Cético | PASSA (onda 1) | Re-captura pós-correção conferida contra o erro nomeado; nenhum PASSA acima sem evidência. |

## Fechamento ondas 1–3 — AUD-01/03/08 (16/12/2026)

Base auditada: HEAD `5c26f07` (relido ao vivo antes deste commit de
fechamento). Folha de contato comparativa nova das 86 interfaces
(desktop+mobile, folha 07) olhada item a item; vizinhos mais
parecidos e diferenciação em `docs/DESIGN.md`.

| Auditor | Veredito | Evidência |
|---|---|---|
| AUD-01 Design/personalidade | PASSA | Motivo próprio (torre de controle escura com globo e radar) na folha de contato 07; vizinhos nomeados em `docs/DESIGN.md` com diferenciação de motivo/composição/cabeçalho; sem hero gradiente genérico nem emoji-iconografia como estrutura. |
| AUD-03 UX/responsivo | PASSA | Roteiro nos 3 viewports (carga, foco de teclado, rolagem e retorno): desktop: HTTP 200, 7 elementos interativos, foco de teclado em SELECT:0.5x
1x
2x
4x, overflow 0px, erros de console 0; tablet: HTTP 200, 7 elementos interativos, foco de teclado em SELECT:0.5x
1x
2x
4x, overflow 0px, erros de console 0; mobile: HTTP 200, 7 elementos interativos, foco de teclado em SELECT:0.5x
1x
2x
4x, overflow 0px, erros de console 0. Captura pós-correção: desktop: overflow 0px, erros de console 0; tablet: overflow 0px, erros de console 0; mobile: overflow 0px, erros de console 0. |
| AUD-08 Arsenal aplicado | PASSA | Cadeia referência→decisão→evidência em `docs/DESIGN.md` (baseline A92–A106, WCAG 2.2 AA, material do domínio; dashboard genérico rejeitado com motivo). |

## Correção 2026-12-19: aria dos gráficos e lista rolável (AUD-04)

HEAD base auditado: `d2e654eede30e7c5aa66f5fe44c60533fe592f58` (local igual ao remoto no início do trabalho).

Erros: axe serious `aria-prohibited-attr` x2 nos 3 viewports (aria-label em div sem role no globo 3D e no radar de anomalias), serious `scrollable-region-focusable` x1 no mobile-390 (lista de eventos rolável não focável) e moderate `region` x1 (controles fora de landmark).

Correção: globo e radar ganham `role="img"` com o rótulo existente; a lista de eventos ganha `tabIndex={0}` e nome acessível; os controles viram `section` com `aria-label`, ou seja, região nomeada dentro da estrutura de landmarks.

Evidência: antes, axe ao vivo com as violações acima; depois, build local servido sem interceptação com axe zero nos 3 viewports (inclusive o moderate), console zero, CLS 0 e overflow horizontal 0. Capturas antes e depois olhadas: sem sobreposição, sem corte e sem texto fora de card. Testes de regressão nomeados pelos erros em `tests/elevação.test.ts`; suíte completa 108 passed.
