# SLO e recuperação — radar-vivo — Torre de controle de operações em tempo real

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Caixa-preta e caixa-branca em 31/12/2026

Referência: Google SRE Book, capítulo Monitoring Distributed
Systems. Sintoma caixa-preta deste produto: o painel abrir e o fluxo de eventos atualizar sem tela em branco. Sinal
caixa-branca correspondente: o z-score por KPI, a pontuação do radar e os erros de console da suíte. Chamado imediato só quando o
sintoma atinge quem usa ou quando a causa iminente está nomeada e
bem definida; detalhe interno sem sintoma vai para painel e
registro de investigação, sem chamado por cada variação interna.
Falha escondida por repetição automática conta como causa a
investigar no sinal interno, mesmo com a tela ainda respondendo.

## Quando chamar uma pessoa (ESP-20, 2027-01-01)

A torre é simulação declarada, então o chamado só se justifica com
o conjunto completo: a tela congela ou mostra número que parece real
sem o selo de simulado, existe providência imediata ao alcance (pausar
a simulação, reverter a entrega ou corrigir o gerador) e o impacto é
perceptível para quem assiste, como decisão tomada sobre dado fictício
tomado por verdade. Oscilação de latência do gerador, filtro vazio e
alerta interno sem sintoma vão para registro e painel.
