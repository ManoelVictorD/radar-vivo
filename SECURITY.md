# Política de Segurança — radar-vivo

## Como reportar uma vulnerabilidade

**Não abra uma issue pública** para vulnerabilidade de segurança.

Reporte por e-mail para **victorduarterabelo@gmail.com** com o assunto
`[radar-vivo] vulnerabilidade`, descrevendo:

1. O que você encontrou e onde (arquivo/linha, versão);
2. Como reproduzir (passo a passo);
3. O impacto que você avalia.

**Prazo de resposta:** até 5 dias úteis para o primeiro retorno.
**Prazo de correção:** vulnerabilidade crítica (bloqueante) em até 24 h após a
confirmação; alta na próxima janela de trabalho. O reporte é reconhecido no
CHANGELOG (se você quiser) e nunca gera retaliação.

## O que este projeto faz com os seus dados

- **Nada sai do seu navegador.** Não há conta, servidor, nuvem, analytics ou
  rastreador. Todos os dados exibidos são simulados localmente em JS.
- **Nenhum dado pessoal.** A operação é fictícia ("Vetor Logística"); não há
  nome de cliente, endereço, CPF, e-mail ou qualquer dado real.
- **Nenhum segredo.** Não há chave de API, token ou credencial no código,
  no log ou no histórico.

## O que este projeto NÃO protege

Ver `THREAT-MODEL.md` — a lista honesta: dependência comprometida
(supply chain), zero-day em biblioteca, e os limites da CSP via `<meta>`
no GitHub Pages. Leia antes de confiar cegamente em qualquer software,
incluindo este.

## Dependências e auditoria

- O CI roda, a cada push: Gitleaks (histórico completo), `npm audit
  --audit-level=high` (bloqueante), Trivy (filesystem, HIGH/CRITICAL),
  Semgrep (SAST, ERROR bloqueia, SARIF enviado ao code scanning) e
  dependency review em PRs.
- Dependabot alerts + security updates habilitados; secret scanning +
  push protection habilitados no repositório.
- Todas as Actions do CI são fixadas por SHA e travadas em
  `.github/workflows/actions.lock`.
