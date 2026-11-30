# Tarefa 05: Decks e listas

**Objetivo.** Os módulos Decks e Listas e a tela de detalhe, com o acompanhamento de obtidas.

**Entra.** Visões dos módulos, criar, renomear e apagar, alterar quantidade, remover carta, grade e tabela, filtros, marcadores de obtidas, progresso, diálogo da carta (sem as ofertas), erro de gravação visível.

**Não entra.** Busca, importação, ofertas, "Criar lista", exportação. Os botões entram nas tarefas correspondentes.

**Testes.** CT-06 a CT-13, E2E-01 a E2E-05, E2E-11, E2E-12, E2E-13, E2E-32, E2E-33, E2E-34, E2E-39.

**Atenção.** Toda regra `tipo === 'deck'` trata qualquer outro valor como lista, para novos tipos não exigirem reescrita.

**Arquivos prováveis.** `src/telas/{Decks,Listas,Lista}.tsx`, `src/components/{CartaGrade,CartaTabela,Obtidas,DialogoCarta}.tsx`.

**Resultado (29/11/2026).**
- Feito: as três telas em `src/telas/`; `CartaGrade`, `CartaTabela`, `Obtidas`, `DialogoCarta`, mais `DialogoLista` (criar, renomear e apagar) e `Capa`. As ações de deck e lista estão em `src/lib/dados/acoes.ts`: cada uma muda a tela na hora e manda o lote à fila, com o desfazer e o refazer. `melhorOferta`, `plural` e `nomeCompleto` foram acrescentados aos módulos de cálculo e formato.
- Passam: CT-06 a CT-13 (55 testes com a estrutura); E2E-01 a E2E-05, E2E-11 a E2E-13, E2E-31 a E2E-34 e E2E-39. O E2E-34 pula no celular, como está escrito no teste.
- Fora desta tarefa, como a spec pede: busca, importação, ofertas, "Criar lista", exportação e "Adicionar carta". Esses botões aparecem desabilitados, porque os testes de tela exigem que existam.
- Correção de app: o cliente da fila não lia o corpo da resposta de `/api/gravar`, e o navegador mantinha a requisição ativa. Isso travava o `networkidle` no E2E-39. Agora a resposta é lida e validada (`ok: true`).
- Correção de estilo: o destaque da carta parcial (E2E-13) e o seletor `data-estado` (CT-10) estavam no CSS como `data-s`.
- **Ajuste na infraestrutura de teste (e2e/apoio.ts).** `banco.linhas` passou a ler pela API (`GET /api/dados`), em vez de abrir uma segunda conexão ao PGlite de teste. Duas conexões que leem e gravam ao mesmo tempo faziam o protocolo falhar ("unnamed prepared statement does not exist") nos E2E-33 e E2E-34. As asserções não mudaram; só a forma de ler.
- Ainda sem uso: o botão de busca do cabeçalho (Tarefa 06).
