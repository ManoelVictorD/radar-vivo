# Produto — radar-vivo — Torre de controle de operações em tempo real

Torre de controle de operações em tempo real — KPIs com sparkline, stream de eventos ao vivo, radar de anomalias e globo 3D.

## Persona
Quem sente a dor que este projeto resolve, no contexto de uso real
descrito no README. Sem persona inventada além do uso documentado.

## Métrica de sucesso
A tarefa principal conclui sem erro e sem vazamento: suíte verde,
console limpo, demonstração abrindo e fluxo principal executável de
ponta a ponta por um usuário novo seguindo o "Como usar".

## Critérios de aceite
- Fluxo principal funciona como documentado, com estados de erro claros.
- Nenhum dado sai do dispositivo/serviço sem necessidade declarada
  (ver PRIVACY.md quando aplicável).
- Acessível por teclado, com foco visível e movimento reduzido.
- Regressão coberta por teste automatizado no CI.

## ESP-01 Produto: práticas vigentes (passada de 27/12/2026)

Registro de produto sem número inventado: hipótese aparece como hipótese, sem amostra, usuário ou métrica afirmada. Medição é local quando existir, sem telemetria de terceiros. As oito práticas desta passada: feature toggles com ciclo de vida, árvore de oportunidade e solução com North Star, Kano, CD3, pré-mortem, mapeamento de suposições, mapa de impacto e teste de porta falsa.

### Feature toggles com ciclo de vida

Fonte: Hodgson e Fowler, Feature Toggles. Todo toggle admitido tem tipo, dono, prazo ou condição de remoção e teste nos dois estados; experimento só liga com hipótese e métrica de guarda registradas antes.

| Toggle | Tipo | Dono | Remoção | Teste nos dois estados |
|---|---|---|---|---|
| pausa e velocidade da simulação de 0,5x a 4x | liberação | mantenedor | remover se o controle de tempo virar caminho único consolidado | pausado congela o tick e retomado volta ao mesmo estado |
| foco por região no stream e no globo | ops | mantenedor | sem remoção, é o recorte de leitura revisado a cada região nova | foco filtra evento e pin sem esconder anomalia de outra região no radar |

### Árvore de oportunidade e solução (OST)

North Star (definição registrada, sem telemetria afirmada): anomalias da operação simulada percebidas no radar antes de virarem prejuízo na narrativa, com a lista ranqueada dizendo o que olhar primeiro e o dado declarado como simulado. Definição registrada sem telemetria coletada hoje; métrica como hipótese e instrumentação futura local, sem inventar dado.

Oportunidades a partir da dor real:
- relatório estático mostra o passado e a anomalia aparece já como prejuízo
- KPI solto não diz qual dimensão olhar primeiro
- evento sorteado sem estado não ensina a ler a operação
- globo bonito sem número vira enfeite e não decisão

Soluções comparadas:

| Solução | Decisão | Motivo |
|---|---|---|
| torre de controle com KPI, stream, radar de anomalias e globo, simulação determinística por semente | adotada | anomalia nasce do estado e a lista ranqueia o olhar |
| relatório diário com refresh agendado | descartada | é o passado que o gestor já tem |
| alerta só por limiar fixo de KPI | descartada | limiar fixo não separa anomalia de variação do dia |

Hipótese e teste de suposição com limiar antes de construir: lista ranqueada por pontuação de anomalia faz o gestor olhar primeiro para a dimensão certa. Teste: incidente estrutural plantado por semente; limiar hipotético de apontar a dimensão do incidente sem ler o stream inteiro. Sem amostra coletada.

### Kano (hipótese, sem amostra)

Classificação hipotética com 10 itens, 2 por classe nas classes obrigatória, desempenho, atrativa, indiferente e reversa, sem questionário aplicado e sem coeficiente inventado. Regra de decisão: obrigatória incompleta reprova lançamento; indiferente e reversa só permanecem ou são recusadas com a justificativa registrada.

| Funcionalidade | Classe Kano | Justificativa |
|---|---|---|
| dado simulado declarado em toda a tela | obrigatória | simulação lida como operação real engana a decisão |
| anomalia por z-score sobre janela rolante, com pontuação | obrigatória | sem detecção, o painel é só número mexendo |
| 5 KPI com sparkline e variação contra os últimos 20 segundos | desempenho | quanto mais rápido o desvio aparece, mais cedo o olhar |
| stream de eventos nascido do estado da operação | desempenho | evento coerente ensina a ler causa e efeito |
| lista ranqueada do que olhar primeiro | atrativa | ordena a atenção quando tudo pisca junto |
| globo 3D com pressão por região e mensagem sem WebGL | atrativa | mostra onde a operação aperta, sem tela em branco |
| tema visual da torre de controle | indiferente | não decide a anomalia; justificativa registrada |
| contador decorativo de eventos | indiferente | ajuda pouco além do stream; mantido só com custo baixo |
| conectar na operação real sem declarar a fonte | reversa | dado real sem governança; recusado nesta versão |
| apagar o histórico para o painel parecer calmo | reversa | esconde a anomalia; recusado |

### CD3: custo de atraso dividido pela duração

Custo de atraso por semana em ordem de grandeza declarada como estimativa de produto, unidade relativa própria deste repo, sem dado financeiro medido. Duração até resultado utilizável em semanas, também estimada. Fila ordenada da maior para a menor razão; dependência obrigatória e item de data fixa não são substituídos pela razão. Recalcular quando escopo ou prazo mudar.

| Item candidato | Custo de atraso por semana (estimativa) | Duração até utilizável (semanas, estimativa) | CD3 |
|---|---:|---:|---:|
| explicação da pontuação de anomalia em linguagem simples | 9 | 1,5 | 6 |
| incidente novo de CD sobrecarregado com recuperação guiada | 11 | 2,5 | 4,4 |
| filtro do stream por dimensão do radar | 6 | 1,5 | 4 |
| comparação da operação com a linha de base do dia | 8 | 3 | 2,67 |
| resumo do turno simulado para apresentar a torre | 4,5 | 2 | 2,25 |

### Pré-mortem

Premissa: daqui a um ano o produto fracassou de forma espetacular e pública. Causas plausíveis específicas escritas antes da discussão, cada uma convertida em mitigação, sinal de alerta precoce ou decisão registrada, com dono da mitigação:

- Causa: simulação é apresentada como operação de alguém. Resposta: mitigação: declaração de dado simulado e empresa fictícia nomeada; dono: mantenedor.
- Causa: anomalia demais vira ruído e o gestor ignora o radar. Resposta: sinal precoce: pontuação com nível moderada, alta e crítica; decisão: limiar revisto com caso plantado; dono: mantenedor.
- Causa: globo consome a tela e o KPI some. Resposta: mitigação: KPI, stream e radar com o mesmo peso de leitura; dono: mantenedor.
- Causa: semente diferente em teste e navegador quebra a comparação. Resposta: mitigação: motor determinístico por semente, mesmo estado gera a mesma sequência; dono: mantenedor.
- Causa: histórico cresce sem limite e trava a aba. Resposta: mitigação: histórico limitado por KPI e por evento; dono: mantenedor.

### Mapeamento de suposições

Cada crença classificada em desejabilidade, viabilidade ou factibilidade e posicionada por importância e evidência observável. O quadrante importante e sem evidência é testado primeiro pelo teste mais barato registrado; opinião sem observação conta como ausência de evidência. Decisão de perseverar, pivotar ou encerrar registrada com o resultado do teste.

| Suposição | Tipo | Importância | Evidência | Teste mais barato do quadrante importante sem evidência | Decisão registrada |
|---|---|---|---|---|---|
| gestor quer ver a operação agora, não o relatório de ontem | desejabilidade | alta | baixa | incidente plantado e pergunta o que olhar primeiro | perseverar se apontar a dimensão; reforçar a lista se não apontar |
| pontuação de anomalia é entendida sem estatística | desejabilidade | alta | baixa | explicar a pontuação com as próprias palavras | perseverar; reescrever a explicação onde travar |
| simulação determinística basta para demonstrar a torre | viabilidade | média | média | mesma semente em teste e navegador gerando a mesma sequência | perseverar simulado; declarar o limite se pedir dado real |
| tick de 2 segundos mantém a sensação de ao vivo sem travar | viabilidade | média | média | orçamento de performance medido no CI | perseverar; reduzir custo do globo se reprovar |
| foco por região ajuda sem esconder o resto | desejabilidade | média | baixa | filtrar região com anomalia em outra e observar | perseverar; avisar melhor se esconder |
| incidente novo entra sem quebrar KPI e radar | factibilidade | baixa | média | adicionar incidente de exemplo e rodar a suíte | perseverar se o ciclo for curto |

### Mapa de impacto

Objetivo mensurável no centro, atores que podem ajudar ou bloquear, impacto como mudança de comportamento observável, entregável ligado a impacto nomeado e suposição testável, sem entrega órfã. Fonte: Gojko Adzic, Impact Mapping. Replanejamento registrado quando o impacto for atingido ou a entrega não mover o comportamento.

Objetivo: anomalias da operação simulada percebidas no radar antes de virarem prejuízo na narrativa, com a lista ranqueada dizendo o que olhar primeiro e o dado declarado como simulado.

| Ator | Impacto (comportamento observável) | Entregável | Suposição testável |
|---|---|---|---|
| gestor de operações | olha primeiro para a dimensão ranqueada do radar | explicação da pontuação em linguagem simples | a lista ordena a atenção no incidente plantado |
| coordenador de suporte | filtra o stream pela região em foco | filtro por dimensão e região | o recorte não esconde anomalia vizinha |
| quem avalia a torre para a própria operação | entende que o dado é simulado e o desenho é o produto | declaração de simulação em tela | o limite dito sustenta a conversa |
| mantenedor | planta incidente novo com caso determinístico | incidente com semente e recuperação | o ciclo incidente mais caso é curto |

### Teste de porta falsa

Candidata ainda sem demanda provada: entrada para conectar a torre numa fonte de eventos própria. Ponto de entrada real no lugar onde a necessidade aparece, sugerindo disponibilidade sem cobrar por algo inexistente. Fonte: Testing Business Ideas, seção 2.5 Fake Door.

- Hipótese declarada antes da exposição: quem vê a simulação quer plugar a operação de verdade no mesmo desenho.
- Limiar de decisão definido antes da exposição: limiar definido antes da exposição: construir só se os pedidos de aviso superarem metade dos cliques na janela registrada, com expostos, cliques e pedidos anotados antes da decisão.
- Registro do resultado e retirada do artefato: registro: hipótese, limiar e contagens anotados nesta seção ao fim da janela; sem exposição feita até 27/12/2026, nenhum número é afirmado. Clique leva a aviso honesto de que ainda não existe e de que o dado atual é simulado, sem coletar credencial nenhuma. Retirada: a porta sai ao fim da janela, construída ou não a conexão.
