# Resposta a Incidente — radar-vivo

> Plano curto (baseline A26): o que fazer quando uma vulnerabilidade
> ou incidente for encontrado neste projeto.

## 1. Quem age

- **Responsável:** Manoel Victor Duarte (mantenedor, e-mail
  victorduarterabelo@gmail.com).
- **Repórter:** quem encontrou o problema (ver SECURITY.md — o
  reporte é por e-mail, nunca em issue pública).

## 2. Como conter

| Cenário | Contenção imediata |
| ------- | ------------------ |
| Segredo vazado no repo ou no histórico | Revogar/rotacionar o segredo (segredo vazado = comprometido — apagar do histórico não basta); corrigir, publicar patch; o Gitleaks no CI barra o push com segredo |
| Dependência vulnerável (HIGH/CRITICAL) | Atualizar a dependência (Dependabot) ou registrar o motivo com prazo no THREAT-MODEL; o CI (`npm audit --audit-level=high`, Trivy) bloqueia o merge até resolver |
| Adulteração do deploy (Pages/Actions) | Reverter o commit no `main` e republicar a partir do commit íntegro; revisar o workflow e as Actions fixadas por SHA; o deploy do Pages só acontece via workflow com permissão mínima |
| Site fora do ar | O workflow de uptime (`.github/workflows/uptime.yml`) abre a issue de alerta sozinho; checar o run do `pages.yml` e o status do GitHub Pages; republicar a partir do `main` verde |
| XSS ou valor forjado burlando os filtros | Corrigir o parser fail-closed (`src/lib/filters.ts`) ou o `sanitizeText` (`src/lib/format.ts`); cobrir o vetor com teste adversário (`tests/filters.test.ts` / `tests/property.test.ts`) antes de publicar a correção |
| Simulação mostrando a operação errada (estado inválido) | Corrigir o motor (`src/lib/simulation.ts` / `anomaly.ts`); cobrir com teste de propriedade (invariantes por 50 ticks) antes de publicar |

## 3. Prazos

- **Crítico (segredo vazado, deploy adulterado):** correção em até
  **24 h** após a confirmação.
- **Alto (dependência HIGH/CRITICAL, site fora do ar):** correção na
  próxima janela de trabalho, no máximo **7 dias** (site fora do ar:
  no mesmo dia — o uptime alerta a cada hora).
- **Outros:** próximo ciclo, com prazo registrado na issue.

## 4. Como comunicar

- Usuários afetados: aviso no README (seção de segurança) e na
  release de correção, com o que fazer.
- O repórter recebe retorno em até 5 dias úteis (ver SECURITY.md).
- Sem dado sensível na comunicação pública: nunca reproduzir o
  segredo ou o trecho que vazou.
- O site deixa claro que os dados são **simulados** ("SIMULADO" no
  topo da tela, no rodapé e no README) — ninguém deve tomar decisão
  operacional com base no painel.

## 5. Como registrar (post-mortem)

Toda correção de incidente ganha uma entrada no THREAT-MODEL.md e,
se mudar a superfície de ataque, uma revisão de
`docs/TESTE-ADVERSARIO.md` com:

- o que aconteceu, o vetor, o impacto;
- o controle que falhou e o que mudou;
- o teste (adversário, de propriedade ou de regressão) que passa a
  cobrir o vetor.
