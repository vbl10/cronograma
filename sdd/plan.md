# Plano: aplicativo de cronograma de estudos

## Problema e abordagem

Criar uma aplicação React + TypeScript, utilizando Ant Design, para cadastrar cronogramas, distribuir matérias pelos horários disponíveis e acompanhar a conclusão diária. A aplicação será construída sobre a base Vite já existente em `frontend`, preservando sua configuração atual e evoluindo o projeto por domínio e componentes, sem concentrar a aplicação em `App.tsx`.

Os dados serão persistidos localmente em `localStorage` em um formato versionado. O calendário e a lista diária usarão o horário local do navegador; a conclusão será registrada por matéria em cada dia. A geração distribuirá o total de minutos disponíveis entre as matérias conforme seus pesos e alternará as matérias com priorização de revisão espaçada.

## Todos

1. **Evoluindo a base existente**
   - Preservar a estrutura Vite com React 19 e TypeScript já criada em `frontend`.
   - Instalar `antd` e `@ant-design/icons` no pacote existente com `npm install antd @ant-design/icons`, atualizando `package.json` e `package-lock.json`.
   - Ajustar os scripts e a configuração para desenvolvimento, build, lint e testes, sem duplicar a configuração já disponível.
   - Criar tipos, utilitários de data e estrutura inicial de pastas sobre o código-base atual.
   - Centralizar a paleta no tema global do Ant Design (`ConfigProvider`), incluindo cores de estado do calendário e a interpolação HSL vermelho-verde dos gráficos.

2. **Implementando persistência local**
   - Criar o repositório de cronogramas em `localStorage` com chave versionada.
   - Implementar leitura segura, validação básica dos dados e tratamento explícito de dados inválidos.
   - Cobrir criação, atualização, exclusão e recuperação do estado salvo.

3. **Implementando o algoritmo de distribuição**
   - Calcular o total de minutos disponíveis por dia da semana e no intervalo do cronograma.
   - Converter pesos relativos em cotas de minutos por matéria.
   - Distribuir as cotas ao longo dos dias em rodízio por matéria, limitando cada bloco à duração configurada e variando deterministicamente a ordem nos dias seguintes.
   - Garantir distribuição determinística, sem exceder horários disponíveis e sem depender de ordem aleatória.

4. **Construindo o formulário de cronograma**
   - Permitir nome, período inicial/final, intervalos por dia da semana e cadastro de matérias com peso.
   - Validar períodos, intervalos de horário, pesos e duplicidade de matérias.
   - Gerar ou regenerar o cronograma com feedback visual e preservar o progresso existente quando possível.

5. **Construindo a tela inicial**
   - Exibir os cronogramas salvos em cartões ou lista Ant Design.
   - Permitir abrir, editar e excluir cronogramas com confirmação.
   - Exibir estado vazio com ação clara para criar o primeiro cronograma.

6. **Construindo o painel e a navegação**
   - Criar painel lateral colapsável estático em desktop e drawer overlay em mobile.
   - Listar outros cronogramas salvos e permitir troca rápida entre eles.
   - Manter o estado de abertura responsivo sem duplicar a lógica de navegação.

7. **Construindo a visão detalhada**
   - Exibir calendário Ant Design com nomes truncados e fundo por status: vermelho atrasado, verde concluído, cinza futuro e amarelo atual.
   - Consumir as cores de estado diretamente dos tokens definidos no tema global, sem duplicar valores hexadecimais nos componentes.
   - Exibir a lista completa das matérias do dia selecionado, com o mesmo status e controles individuais de conclusão.
   - Determinar o status pelo dia local: concluído quando todas as matérias do dia estão concluídas; atrasado antes de hoje com pendências; futuro depois de hoje; atual no dia de hoje.

8. **Construindo os indicadores de progresso**
   - Exibir donut do percentual geral concluído com Ant Design Progress.
   - Exibir donuts menores por matéria, usando uma escala HSL contínua de vermelho em 0% para verde em 100%.
   - Derivar a escala de progresso dos tokens de cor do tema e manter a conversão HSL em um utilitário compartilhado.
   - Calcular percentuais com base nas matérias/dias programados, não apenas nas matérias cadastradas.

9. **Testando e validando**
   - Testar algoritmo, limites de horários, pesos, alternância e distribuição em dias sem estudo.
   - Testar persistência, dados inválidos e atualização de conclusão.
   - Testar componentes críticos de formulário, navegação e estados vazios.
   - Executar lint, testes e build de produção.

## Estrutura prevista

A base existente permanece em `frontend/`; os arquivos abaixo serão adicionados ou evoluídos dentro dela.

- `src/types/`: modelos de cronograma, matéria, sessão, progresso e estado persistido.
- `src/lib/`: utilitários de datas, armazenamento e algoritmo de geração.
- `src/hooks/`: acesso aos cronogramas e sincronização com `localStorage`.
- `src/components/layout/`: shell, cabeçalho, sidebar responsiva e drawer mobile.
- `src/components/schedules/`: lista inicial, cartões e formulário/editor.
- `src/components/calendar/`: calendário, célula diária e lista detalhada do dia.
- `src/components/progress/`: donuts geral e por matéria.
- `src/pages/`: tela inicial e tela de detalhes.
- `src/theme/`: tema global do Ant Design e tokens compartilhados da paleta.
- `src/App.tsx`: composição mínima da aplicação, evoluindo o componente inicial existente.

## Decisões e considerações

- O usuário poderá marcar cada matéria do dia individualmente; o status do dia deriva das matérias concluídas.
- Os pesos representam participação relativa no total de horas disponíveis. Como o total de minutos é calculado a partir dos intervalos informados, não haverá uma carga horária separada por matéria nem uma situação de capacidade insuficiente.
- A estratégia será ponderada por matéria: matérias com maior peso recebem mais minutos e as sessões são distribuídas em rodízio, com a ordem variando deterministicamente entre dias de estudo.
- A duração do bloco de estudo é configurável; o padrão inicial é 120 minutos, equivalente ao limite do site de referência.
- Os intervalos serão representados por início/fim em horário local e poderão incluir múltiplos blocos por dia da semana.
- A geração será determinística para que editar ou regenerar produza o mesmo resultado dado o mesmo conjunto de entradas.
- O progresso será persistido junto ao cronograma; a regeneração deve preservar conclusão apenas para sessões que continuam correspondendo à mesma data e matéria.
- O projeto não terá backend; todas as operações serão locais e explicitamente tratadas como indisponíveis caso o `localStorage` falhe.
- A paleta será definida uma única vez no tema do `ConfigProvider`; componentes devem usar os tokens do tema, enquanto a escala percentual será calculada a partir dos tokens HSL definidos nesse tema.
- A implementação aproveitará o Vite, React, TypeScript, ESLint e os scripts já configurados em `frontend`; `antd` e `@ant-design/icons` serão instalados no pacote existente, junto com o ambiente de testes necessário.
- O conteúdo inicial de `App.tsx`, `index.css` e `README.md` será substituído ou expandido conforme a funcionalidade, sem recriar o projeto.

## Critérios de conclusão

- Criar, editar, abrir e excluir cronogramas sem perda de dados locais.
- Visualizar o calendário e os detalhes do dia selecionado em desktop e mobile.
- Marcar matérias como concluídas e ver os status e gráficos refletirem imediatamente o progresso.
- Gerar uma distribuição cuja soma de minutos corresponda ao total disponível e respeite os pesos relativos.
- A aplicação deve compilar, passar nos testes definidos e manter a interface consistente com os componentes Ant Design.
