# Tarefa 09: Criar lista a partir de um deck

**Objetivo.** Gerar listas independentes a partir de um deck, pelo botão ou por seleção.

**Entra.** Botão "Criar lista", modal com as origens, modo de seleção de cartas, barra de seleção, link para o deck de origem.

**Não entra.** Atualizar obtidas ao comprar de uma lista (decisão 5 da spec).

**Testes.** CT-20, E2E-21, E2E-22, E2E-23.

**Arquivos prováveis.** `src/components/{DialogoCriarLista,BarraSelecao}.tsx`, `src/telas/Lista.tsx`.

**Resultado (30/11/2026).**
- Feito: `DialogoCriarLista` (nome sugerido "Faltam:", "Todas:" ou "Seleção:" mais o nome do deck, até a pessoa editar; origem sem cartas indisponível; botão "Criar lista com N cartas"). Em `Lista.tsx`, botão "Criar lista" (indisponível em deck vazio), "Selecionar cartas"/"Cancelar seleção", caixas "Selecionar <carta>" na grade e barra de seleção inline (sem `BarraSelecao.tsx`, que seria um componente de um uso só). Ação `criarListaDoDeck` em `src/lib/dados/acoes.ts`, em um lote só, usando a regra da Tarefa 02. Depois de criar, a tela vai para a lista nova.
- Decisões de implementação: a seleção existe só na grade, como no protótipo; ativar a seleção troca a visão para grade.
- Passam: CT-20 (CT-01 a CT-20, 103 testes); E2E-21, E2E-22 e E2E-23 no desktop, junto com E2E-01 a E2E-05, E2E-11 a E2E-15, E2E-32 a E2E-34 e E2E-39 (35 de 35). Celular no marco da 11.
- Verificação: `tsc -b` e `oxlint` limpos; Vitest 318 passam, e as 18 falhas são todas da Tarefa 10 (CT-21, UT-28, UT-29, UT-46, UT-47).
