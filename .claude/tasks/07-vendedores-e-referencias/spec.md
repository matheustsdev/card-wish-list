# Tarefa 07: Vendedores e referências

**Objetivo.** Cadastrar vendedores, registrar ofertas e manter os valores de referência.

**Entra.** Tela de vendedores com "Onde comprar o que falta", frete padrão opcional, ofertas no diálogo da carta, tela de referências com filtro e data da alteração.

**Não entra.** Comparação e pacotes.

**Testes.** CT-16 a CT-18, E2E-14, E2E-15, E2E-16.

**Atenção.** O campo de quantidade da oferta se chama "Disponível", e o texto "quero N" do diálogo da carta muda junto (D2). A lista de referências inclui cartas que só estão em pacotes, o que o protótipo não faz. Sem vendedores, o formulário de oferta aponta para o cadastro.

**Arquivos prováveis.** `src/telas/{Vendedores,Referencias}.tsx`, `src/components/{FormOferta,DialogoCarta}.tsx`.

**Resultado (30/11/2026).**
- Feito: tela `Vendedores` (resumo, "Onde comprar o que falta", "Locais de compra", "Novo vendedor"); `DialogoVendedor` (criar, editar, apagar com a consequência nomeada); tela `Referencias` (filtro, valor e data); `FormOferta` e campo "Valor de referência" no `DialogoCarta`, com o campo "Disponível" (D2). Ações `salvarVendedor`, `apagarVendedor`, `salvarOferta`, `removerOferta` e `definirReferencia` em `src/lib/dados/acoes.ts`, cada uma com aplicar e reverter. Regra `ondeComprar` em `src/lib/calc/index.ts`.
- Decisões de implementação: "Onde comprar o que falta" soma o que falta em todas as listas (em deck, o que falta; em lista, a quantidade toda). A tela de referências lista todas as cartas do catálogo, inclusive as que só estão em pacotes. O campo de referência é um componente só (`CampoReferencia`), usado nas duas telas.
- Passam: CT-16, CT-17 e CT-18 (15 testes de tela); E2E-14, E2E-15 e E2E-16 no desktop (junto com E2E-01 a E2E-13 e E2E-06 a E2E-10, E2E-30, todos verdes). Não rodei o celular: fica para o marco da Tarefa 11, conforme o gate por tarefa.
- Verificação: `tsc -b` e `oxlint` limpos; 212 testes de tela, de regra e de banco das tarefas 02 a 06 passam.
