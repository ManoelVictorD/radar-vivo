# Runbook de operação: radar-vivo

Procedimento derivado do README, dos workflows em `.github/workflows/`
e de `docs/SLO.md` e `docs/ROLLBACK.md` deste repositório. Nada aqui
foi inventado: sem endpoint, contato ou etapa que o repositório não
tenha. A URL do canário de segurança nunca é acessada nem citada
neste roteiro.

## Escopo

Torre de controle de operações em tempo real com dados simulados de uma operação logística fictícia: nenhum número, pedido ou valor é real. KPIs, stream de eventos, radar de anomalias e globo 3D rodam no navegador e o deploy é estático.

## Subida local

Pré-requisito do README: Node 24.24.0 ou maior.

```bash
npm ci
npm test
npm run lint
npm run build
npm run preview
```

O preview abre em http://localhost:4173/radar-vivo/. Sem WebGL, o globo mostra mensagem, nunca tela em branco.

## Publicação

Push na branch principal dispara `ci.yml`, `canary-trava.yml`, `fuzz.yml`, `mutacao.yml`, `pre-commit.yml`, `scorecard.yml`, `secret-scan.yml`, `socket.yml` e `zap.yml`. O workflow `pages.yml` publica o painel e `release.yml` cuida das releases.
Não publique com CI vermelho.

## Saúde e verificação

Confira `uptime.yml`, o painel abrindo com console limpo, a simulação respirando a cada 2 segundos e os controles de pausar, velocidade, foco por região e reinício com nova semente.
O `docs/SLO.md` pede demonstração e serviço disponíveis e íntegros,
com orçamento de erro mensal de 1% das verificações de uptime.
Falha de uptime só fecha com recuperação verificada, nunca por
silêncio.

## Incidente

- Painel parado ou anomalia que não aparece: confira primeiro se a simulação está pausada e a velocidade escolhida; os eventos nascem do estado da operação, não de sorteio solto.
- Globo em branco: confira o suporte a WebGL do navegador; a mensagem de ausência é o comportamento esperado sem WebGL.
- Roteiro geral em `docs/INCIDENT-RESPONSE.md`.
- Registre o observado, o commit em produção e o horário antes de
  corrigir. Correção entra pelo fluxo normal, com CI verde, nunca por
  edição direta no artefato publicado.
- Vulnerabilidade ou segredo exposto nunca vai para issue pública:
  siga o canal privado de `SECURITY.md`.

## Rollback

- Identifique a última release ou tag boa em GitHub Releases.
- Restaure o artefato dela: no Pages, redeploy do commit da tag; no
  serviço, a imagem ou o binário da release, sem tocar dado do
  usuário, conforme `docs/ROLLBACK.md`.
- Verifique depois: demonstração abrindo, console limpo e suíte
  verde no commit restaurado.
- Registre causa e correção no `CHANGELOG.md` antes de nova release.
- Exercite este roteiro a cada release maior, como pede
  `docs/ROLLBACK.md`.

## Contatos e papéis

- Mantenedor: conta `ManoelVictorD` no GitHub, dona do repositório.
- Dúvida de uso e bug: templates de issue do repositório, sem dado
  pessoal nem segredo, conforme `SUPPORT.md`.
- Segurança: somente o relato privado descrito em `SECURITY.md`.
- Não há plantão, telefone nem e-mail de suporte publicados neste
  repositório; não prometa prazo fora de `SUPPORT.md` e `docs/SLO.md`.
