# Card Wish List: plano de testes

Catálogo de todos os testes de [`spec.md`](spec.md). O protótipo [`design/index.html`](../design/index.html) é a referência visual e de comportamento. Onde ele diverge da spec, a spec vence e o teste segue a spec.

**Estado: suíte escrita e congelada (Tarefa 01).** Os testes falham pelo motivo esperado até as tarefas 02 a 11 existirem. Decisões D1 a D8 respondidas. Em 05/11/2026 a planilha foi trocada por Postgres no Supabase com Drizzle (D8). IDs retirados não são reutilizados. Os testes marcados com `[Dn]` seguem as decisões listadas em [`.claude/tasks/README.md`](../.claude/tasks/README.md).

## 1. Como os testes rodam

| Tipo | Ferramenta | Onde | Toca serviço real? |
| --- | --- | --- | --- |
| `UT-xx` | Vitest | `src/lib/**/__tests__`, `server/**/__tests__` | Não. `fetch` é simulado, e os testes de banco rodam no PGlite (Postgres em memória) com as mesmas migrações do Supabase. |
| `E2E-xx` | Playwright + `@axe-core/playwright` | `e2e/` | Não. O servidor usa um `DATABASE_URL` local servido por `e2e/db-server.mjs` (PGlite). Lorcast e CDN são simulados com `page.route` e no servidor falso. |
| `SMK-xx` | Comando manual | `scripts/smoke.mjs` | Sim, no projeto Supabase, com toda gravação dentro de uma transação desfeita no fim. Nunca roda no CI. |
| `CT-xx` | Vitest + Testing Library (jsdom) | `src/__tests__/**`, `src/test/` | Não. A aplicação inteira é renderizada no jsdom, com `fetch` simulado por `src/test/servidor-falso.ts`. |

- **Viewports.** Todo E2E roda nos projetos `mobile` (390 x 800) e `desktop` (1280 x 800), os mesmos de `design/canvas.html`, salvo indicação na linha.
- **Isolamento.** Cada E2E começa com o banco de teste esvaziado e recriado a partir de `e2e/fixtures/seed.ts`. O `playwright.config.ts` falha se o `DATABASE_URL` não for `localhost`.
- **Dados.** O seed é o exemplo do protótipo, com os ids reais `crd_...`. Valores sempre em centavos inteiros.
- **Cobertura.** Mínimo de 80% em `src/lib/**`. Ficam fora da conta `src/lib/dados/acoes.ts`, `src/lib/dados/contexto.tsx` e `src/lib/exportar/desenhar.ts`, que só rodam no navegador e são cobertos pelos E2E (aprovado em 30/11/2026).
- **Coluna `seq`.** Seis tabelas têm uma coluna interna `seq` (ordem de criação, migração `0002`), que não faz parte do modelo. O UT-32 e o UT-51 a desconsideram ao comparar colunas e linhas com o modelo (aprovado em 30/11/2026). IDs e critérios iguais.
- **Gate por tarefa.** Ao fechar uma tarefa, rodar só os IDs dela (seção "Tarefa → testes") e os das tarefas anteriores que tocam as mesmas telas. E2E no desktop, por `--project=desktop --grep "E2E-(...)\b"`. Unitários e de tela, por `-t "UT-(...)|CT-(...)"` nos arquivos da tarefa. O celular e a suíte completa ficam para o marco da Tarefa 11 e antes de publicar. Os IDs não mudam: o filtro só escolhe quais rodam.

### Valores de conferência do seed

Calculados à mão a partir do protótipo, para os testes não copiarem o resultado da implementação.

| Caso | Esperado |
| --- | --- |
| Deck "Rubi e Ametista" | 24 cartas, 13 obtidas, 11 faltam, R$ 1.202,00 para comprar o que falta |
| Pacote p1, referência | 11 cartas, subtotal 120200, frete 2500, total 122700 |
| Pacote p1, Bazar do Capitão | subtotal 112050, frete 1850, total 113900, cobertura 11 de 11, -8800 contra a referência, **o mais barato** |
| Pacote p1, Empório Arcano | subtotal 128500, frete 2200, total 130700, cobertura 11 de 11 |
| Pacote p1, Grupo de trocas | subtotal 7100, frete 0, total 7100, cobertura 4 de 11, -4400 contra a referência das mesmas cartas, **nunca o mais barato** |
| Maui no Bazar contra a referência | 3100 contra 3500: -400 e -11,4% |

## 2. Testes unitários

### Regras de negócio (`src/lib/calc`)

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| UT-01 | Conceitos | Falta é `quantidade - obtida`, nunca negativa: (4, 1) dá 3 e (2, 5) dá 0. |
| UT-02 | RF-04, RF-11 | Resumo do deck soma as linhas: 24, 13 e 11 no seed. Obtidas acima da quantidade contam só até a quantidade. Deck vazio dá zeros sem divisão por zero. |
| UT-03 | RF-04, Conceitos | Resumo da lista traz total e cartas sem oferta. Um `tipo` desconhecido (`troca`) se comporta como lista, sem mudar as funções comuns. |
| UT-04 | RF-04 | Custo pela referência conta só o pendente, deixa de fora cartas sem referência e informa quantas ficaram de fora. |
| UT-05 | RF-09 | Filtros `todas`, `faltam` e `completas` devolvem as linhas e as contagens certas. |
| UT-06 | RF-10 | Obtidas aceita de 0 até a quantidade. Escolher o valor atual reduz em um, e valor fora da faixa é limitado. |
| UT-07 | RF-02 | Quantidade tem mínimo 1. Reduzir abaixo das obtidas reduz também as obtidas. |
| UT-08 | RF-06 | Adicionar carta já presente soma à quantidade e não cria linha. |
| UT-09 | RF-20 | Origem "só as que faltam" traz só cartas incompletas, com a quantidade que falta. |
| UT-10 | RF-20 | Origem "todas" traz a quantidade do deck. Sem nada faltando, a origem padrão é "todas" e "faltam" fica indisponível. |
| UT-11 | RF-21 | Origem "selecionadas" usa a quantidade que falta ou, se a carta estiver completa, a quantidade do deck. |
| UT-12 | RF-22 | A lista criada guarda `origem_lista_id` e é uma cópia: alterar o deck depois não muda a lista. |
| UT-13 | RF-13 | Uma carta aceita ofertas de vários vendedores. Nova oferta do mesmo vendedor para a mesma carta substitui a anterior, pois a chave da tabela `ofertas` é esse par. |
| UT-14 | RF-14, RF-15 | Valor novo grava a data. Valor igual mantém a data. Campo vazio remove a referência. Valor inválido não altera nada. |
| UT-15 | RF-16 | Diferença em centavos e percentual com uma casa (-400 e -11,4%). Sem referência, ou com referência 0, o percentual é nulo e não há divisão por zero. |
| UT-16 | RF-17, RF-18 | Total do vendedor é subtotal + frete, e o frete do pacote tem precedência sobre o frete padrão, inclusive quando é 0. Confere Bazar e Empório do seed. |
| UT-17 | RF-17, RF-18 | Total de referência inclui o frete de referência (122700) e conta as cartas sem referência que ficaram de fora. |
| UT-18 | RF-19 | A quantidade da oferta é a disponível. Cobertura é `min(disponível, pedido)` somado por carta: 4 de 11 no Grupo. `[D2]` |
| UT-19 | RF-19 | O mais barato sai só de vendedores completos: Bazar, mesmo com o Grupo tendo total menor. Sem completos, ou com pacote vazio, não há mais barato. |
| UT-20 | RF-16, RF-17 | "Contra a referência" compara as mesmas cartas (Grupo: -4400). Carta sem referência sai dos dois lados da conta, em vez de contar o preço contra zero. `[D7]` |
| UT-21 | RNF-05 | Todos os resultados de cálculo são inteiros, inclusive com valores como 1999 x 3 e frete. |
| UT-22 | RNF-05 | Entrada de valor: `1.234,50`=123450, `12,5`=1250, `12.50`=1250, `1.234`=123400, `0`=0. Dão nulo: vazio, só espaços, `abc`, `-1`, `12,345`. `[D4]` |
| UT-23 | RNF-05 | Formatação em reais de 0, 1850 e 123450, e valor simples para campos (`18,50`). |
| UT-57 | RF-19a | Divisão pelo menor total, com um frete por vendedor: no seed, 7 cartas no Bazar e 4 no Grupo, 112950. Respeita os vendedores permitidos, não abre frete que não compensa, desempata por menos vendedores e iguala a força bruta em casos sorteados. |

### Importação e busca (`src/lib/import`, `server/rotas/cartas.ts`)

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| UT-24 | RF-07 | Leitura de linhas: `4 Mickey Mouse - Brave Little Tailor`, `4x Maui` e sem número (quantidade 1). Linhas em branco somem. `0 Maui` vira linha a corrigir, e nunca é ignorada. |
| UT-25 | RF-08 | Classificação: uma correspondência exata é encontrada; várias exatas ou vários resultados são ambíguas; resultado único é encontrada; nenhum é não encontrada; falha na busca é um estado próprio com nova tentativa. |
| UT-26 | RF-08 | Só pode salvar quando toda linha está resolvida. Ambígua sem escolha e não encontrada não corrigida nem descartada bloqueiam o salvamento. `[D5]` |
| UT-27 | RNF-01 | A importação faz uma busca por vez, com pelo menos 50 ms entre o fim de uma e o início da outra (relógio simulado), e consulta repetida não gera nova requisição. |
| UT-48 | RNF-01, RNF-04 | `GET /api/cartas/busca` codifica a consulta, responde com `Cache-Control` de pelo menos 86400 s e devolve 502 sem cache quando a Lorcast falha. |

### Banco: leitura e modelo (`server/db`, `server/rotas/dados.ts`)

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| UT-31 | RNF-05, RNF-08 | As linhas do banco viram o modelo tipado: centavos inteiros, `numero` como texto, `obtidas` padrão 0, frete padrão nulo, origem nula. `[D7]` |
| UT-32 | RNF-08, RNF-09 | As migrações criam as 9 tabelas com as colunas de `modelo-planilha.xlsx`, com RLS ligado em todas e nenhuma política: a role `anon` não lê nem grava nenhuma tabela. `[D8]` |
| UT-33 | RNF-05, RNF-08 | O banco recusa centavos negativos, quantidade menor que 1, `obtidas` negativa e chave estrangeira inexistente. Um valor inválido nunca vira 0. `[D8]` |
| UT-34 | RF-15 | `alterado_em` é `timestamptz` e aparece como `28/10/2026 às 19:12` no fuso de São Paulo. |
| UT-35 | RF-03, RNF-08 | Apagar a lista de origem deixa `origem_lista_id` nula ("sem deck de origem"). Uma carta com itens não pode ser apagada de `cartas`. |
| UT-56 | RNF-08 | `GET /api/dados` devolve as 9 tabelas com `Cache-Control: no-store`. Banco indisponível ou pausado vira 503 com erro próprio, nunca uma resposta vazia. `[D8]` |

### Banco: gravação (`server/db`, `server/rotas/gravar.ts`)

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| UT-36 | RF-03 | Apagar uma lista remove ela e seus `itens` (cascata no banco), sem apagar as listas com `origem_lista_id` igual. |
| UT-37 | RF-12 | Apagar um vendedor remove também suas `ofertas` e `pacote_fretes`. |
| UT-38 | RF-17 | Apagar um pacote remove também seus `pacote_itens` e `pacote_fretes`. |
| UT-39 | RF-05, RNF-04 | Adicionar carta grava também a linha em `cartas`, para a lista abrir sem a API. |
| UT-40 | RF-07, RNF-08 | Salvar uma importação gera **um único** lote, aplicado em uma transação, com N cartas. |
| UT-41 | RNF-08 | A fila de gravação envia um lote por vez, na ordem, e une alterações seguidas da mesma linha na última. |
| UT-42 | RNF-08 | Falha de gravação desfaz a alteração otimista e expõe erro com nova tentativa. Nada se perde em silêncio. |
| UT-43 | RNF-09 | `POST /api/gravar` recusa com 400, sem abrir transação: tabela ou coluna fora do modelo, tipo errado, valor negativo, lote vazio ou com mais de 500 operações. |
| UT-44 | RNF-09 | O `DATABASE_URL` nunca aparece em resposta, erro ou log. Erros do Postgres viram mensagem genérica para o navegador. |
| UT-45 | RNF-08 | Uma operação que falha no meio do lote desfaz as anteriores, e a resposta é erro, nunca sucesso parcial. `[D8]` |
| UT-51 | RNF-08 | Inserir e atualizar pela chave (upsert) e excluir por filtro funcionam em todas as tabelas. |
| UT-53 | RNF-09 | Texto com aspas, `;`, `--`, `=` e acentos é gravado e lido igual, pois toda consulta é parametrizada. |

### Exportação (`src/lib/exportar`, `server/rotas/imagem.ts`)

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| UT-28 | RF-25a | Colunas começam em 8 e ficam entre 2 e 12. |
| UT-29 | RF-25, RF-25a | O layout calcula o tamanho da imagem, a proporção 5:7 de cada carta e a etiqueta `4x` no canto superior direito, sem título. |
| UT-46 | RNF-02 | `/api/imagem` só aceita `https://cards.lorcast.io/`. Recusa outro host, `cards.lorcast.io.evil.com`, `user@host`, `http:` e redirecionamento para fora. |
| UT-47 | RNF-02, RNF-03 | Devolve os bytes e o `Content-Type` da imagem no mesmo domínio, com cache. Resposta que não é imagem vira 502. |

## 3. Testes E2E

### Decks e listas

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| E2E-01 | RF-04 | `/` abre em Decks e mostra total, obtidas e faltam de cada deck: 24, 13 e 11. |
| E2E-02 | RF-04 | Listas mostra total, deck de origem e cartas sem oferta. Lista cujo deck foi apagado mostra "Sem deck de origem". |
| E2E-03 | RF-01 | Criar deck e lista vazios pelo nome. Depois de recarregar, continuam lá, e o banco de teste tem as linhas. |
| E2E-04 | RF-02 | Renomear, alterar quantidade e remover carta persistem depois de recarregar. |
| E2E-05 | RF-03 | Apagar pede confirmação citando o nome. Cancelar mantém. Confirmar apaga o deck e mantém as listas criadas dele. |
| E2E-11 | RF-09 | Grade e tabela nos decks e nas listas. Filtros com contagem só nos decks. |
| E2E-12 | RF-10, RF-11 | Marcar obtidas atualiza os totais sem recarregar e persiste. |
| E2E-13 | RF-11 | Cartas incompletas têm destaque diferente das completas. |
| E2E-32 | RNF-08 | Com a gravação falhando, a alteração volta atrás, aparece uma mensagem, e "tentar de novo" grava quando o serviço volta. |
| E2E-33 | RNF-08 | Vários cliques rápidos em obtidas e quantidade terminam com o último valor no banco de teste. |
| E2E-34 | Decisão 1 | Alteração feita em um contexto de navegador aparece em outro ao recarregar. Só `desktop`. |

### Busca e importação

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| E2E-06 | RF-05 | A busca mostra imagem, nome, versão, coleção e custo, e adiciona ao deck, à lista ou ao pacote escolhido. |
| E2E-07 | RF-06 | Adicionar a mesma carta duas vezes resulta em uma linha com a quantidade somada. |
| E2E-08 | RF-05 | Sem destino disponível, o botão de adicionar fica indisponível com explicação. O protótipo avisa "adicionada" sem adicionar. |
| E2E-09 | RF-07, RF-08 | Colar o texto mostra o aviso com as cartas encontradas e só as linhas ambígua e não encontrada. O botão de salvar fica bloqueado até resolver todas. `[D5]` |
| E2E-10 | RF-08 | Escolher a versão, corrigir o nome e descartar uma linha resultam na importação exata do que foi revisado, em um único lote. |
| E2E-30 | RNF-04 | Com a API fora do ar, as listas abrem com imagem e dados salvos, e a busca mostra o erro e um "tentar de novo" que funciona. |

### Vendedores, referências e comparação

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| E2E-14 | RF-12 | Criar, editar e apagar vendedor. Frete padrão pode ficar vazio. Apagar cita quantas ofertas somem e as remove, junto com os fretes de pacote. `[D7]` |
| E2E-15 | RF-13 | Registrar ofertas de dois vendedores, substituir a do mesmo vendedor e remover. Valor inválido mostra aviso e não grava. Sem vendedores, o formulário aponta para o cadastro. O campo se chama "Disponível", e não "Quero" como no protótipo. `[D2]` |
| E2E-16 | RF-14, RF-15 | Filtrar por nome, definir valor e ver data e hora. Salvar o mesmo valor mantém a data. A lista inclui cartas que só estão em pacotes. |
| E2E-17 | RF-16 | A matriz mostra, em cada oferta, a diferença em valor **e** em percentual ao lado da referência. O protótipo mostra só o percentual na matriz. `[D3]` |
| E2E-18 | RF-17 | Criar pacote a partir de um deck e de uma lista, adicionar carta, e conferir os totais do seed e o mais barato. Apagar pacote pede confirmação. |
| E2E-19 | RF-18 | Editar o frete de um vendedor e o da referência muda os totais e persiste. |
| E2E-20 | RF-19 | O Grupo aparece com "4 de 11" e "só 1 de 2", sem destaque de mais barato. Sem vendedor completo, a tela diz que nenhum cobre o pacote. |

### Criar lista a partir de um deck

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| E2E-21 | RF-20 | O modal abre com "Só as cartas que faltam" marcada e nome alterável. Em deck completo, essa opção fica indisponível e "Todas" vem marcada. |
| E2E-22 | RF-21 | Selecionar cartas abre o mesmo modal com "Cartas selecionadas" marcada e as quantidades certas. |
| E2E-23 | RF-22 | A lista mostra o link do deck de origem. Mudar o deck depois não altera a lista. |

### Exportação

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| E2E-24 | RF-23, RF-24, RNF-02, RNF-03 | "Baixar PNG" gera arquivo com assinatura PNG em decks e listas, e todas as imagens passam por `/api/imagem`. |
| E2E-25 | RF-24, RNF-03 | "Copiar imagem" põe `image/png` na área de transferência. Sem permissão, avisa e sugere baixar. Só Chromium. |
| E2E-26 | RF-25, RF-25a | Começa em 8 colunas. `-` e `+` param em 2 e 12, e a prévia acompanha. |
| E2E-27 | RF-25, RF-25a | O arquivo baixado é igual, pixel a pixel, à prévia. Tem o degradê do protótipo, nenhum título, e a etiqueta preta `4x` no canto superior direito. |

### Interface e requisitos gerais

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| E2E-28 | RF-26, RNF-08 | Tema e tinta continuam ao recarregar, ficam em `localStorage` (`cwl-tema`) e não geram gravação no banco. |
| E2E-29 | RF-27 | Nenhuma rota ou diálogo tem rolagem horizontal da página em 320, 390 e 1280 px. Toda função é alcançável no celular. |
| E2E-31 | RNF-08 | Com o banco indisponível, aparece erro com "tentar de novo", **nunca** a tela vazia "Nenhum deck ainda". |
| E2E-35 | RNF-06 | O rodapé traz a frase de não aprovação pela Disney e pela Ravensburger e o crédito à Lorcast. Não há cobrança nem paywall. |
| E2E-36 | RNF-07 | O axe-core não acha violações nas telas principais e diálogos, nas 18 combinações de tema e tinta, incluindo contraste de 4.5:1. Só `desktop`. |
| E2E-37 | RNF-07 | Só com o teclado: criar deck, adicionar carta, marcar obtidas, fechar diálogo com Esc, com foco visível e devolvido ao controle de origem. |
| E2E-38 | RNF-09 | O `DATABASE_URL`, o host e a senha do banco não aparecem em nenhuma resposta, HTML ou JavaScript enviado ao navegador. |
| E2E-39 | RNF-08 | Com o banco vazio, Decks mostra "Nenhum deck ainda" com o botão de criar, e o primeiro deck criado aparece sem recarregar. `[D8]` |
| E2E-40 | Decisão do protótipo | Cores, raios e fontes calculados dos elementos principais são iguais aos de `design/index.html`, aberto no mesmo teste, nos 3 temas. Nenhum hex fica fixo no teste. |

## 3b. Testes de exibição em tela (CT-xx)

Renderizam a aplicação inteira no jsdom e conferem o que a pessoa vê: títulos, textos, botões, campos e valores em reais, com os textos do protótipo. Não conferem cor, tamanho nem layout; isso é E2E-29 e E2E-40. Os contratos de nomes que os testes usam estão na spec da Tarefa 01.

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| CT-01 | Interface | Navegação com os 5 módulos, módulo atual marcado com `aria-current`, a marca leva à tela inicial. Lista de deck marca Decks como atual. |
| CT-02 | RNF-08 | Enquanto a leitura não chega, mostra "Carregando" (`role="status"`) e nunca a tela vazia. |
| CT-03 | RNF-08 | Falha de leitura mostra alerta com "Tentar de novo" e nunca a tela vazia. |
| CT-04 | RNF-06 | Rodapé traz a atribuição à Disney e à Ravensburger e o crédito à Lorcast. |
| CT-05 | RF-26 | Seletor oferece 3 temas e 6 tintas, aplica o tema na página e salva a escolha no aparelho. |
| CT-06 | RF-04 | Decks: título, resumo "2 decks, 11 cartas faltam", colunas do protótipo, progresso e custo de cada linha, link para o deck. |
| CT-07 | RF-04 | Listas: resumo, colunas, deck de origem como texto, "Sem deck de origem" quando o deck não existe. |
| CT-08 | RF-04, RF-11 | Cabeçalho do deck: contagem, obtidas, faltam, custo do que falta, botões do protótipo. |
| CT-09 | RF-09 | Abas de filtro com contagem de cópias, iguais às do cabeçalho (24, 11 e 13); "Faltam" e "Completas" filtram a grade. |
| CT-10 | RF-10, RF-11 | Carta na grade: quantidade "2x", marcadores de obtida, "falta N" ou "completa", estado em `data-estado`. |
| CT-11 | RF-09 | Deck em tabela: colunas do protótipo, referência e melhor oferta de cada carta, botões de quantidade. |
| CT-12 | RF-22 | Tela de lista: origem como link para o deck, cartas sem oferta e total pela referência. |
| CT-13 | RF-04 | Sem dados: "Nenhum deck ainda" com botão de criar; lista inexistente mostra "Lista não encontrada". |
| CT-14 | RF-05 | Diálogo de busca: campo, destino com grupos Decks, Listas e Pacotes, resultados com imagem, versão e custo; "Adicionar" desabilitado sem destino. |
| CT-15 | RF-07, RF-08 | Revisão: "Revisar" desabilitado sem texto; aviso das encontradas, que não viram linha; linhas escolha a versão, corrigir e descartar; importar bloqueado com pendência. |
| CT-16 | RF-12 | Vendedores: resumo, seções "Onde comprar o que falta" e "Locais de compra", frete padrão e ofertas. |
| CT-17 | RF-13 | Diálogo da carta: coleção e número, ofertas com valor e disponível, formulário com "Disponível" e sem "Quero", referência. |
| CT-18 | RF-14, RF-15 | Referências: resumo, valor e data, campo vazio sem referência, filtro por nome. |
| CT-19 | RF-16, RF-17, RF-19 | Comparar: abas, mais barato com R$ 1.139,00, R$ 88,00 abaixo da referência, matriz com diferença em valor e percentual, "só 1 de 2", fretes editáveis, cobertura "4 de 11". |
| CT-20 | RF-20, RF-21 | Modal "Criar lista": nome sugerido, "Só as cartas que faltam" marcada com 11, "Todas" com 24, botão com a quantidade, deck completo. |
| CT-21 | RF-25, RF-25a | Gerar imagem: começa com 8 colunas, limites de 2 a 12, prévia, botões "Baixar PNG" e "Copiar imagem". |
| CT-22 | RF-19a | Dividir entre vendedores: R$ 1.129,50, R$ 9,50 a menos que tudo no Bazar, cartas de cada vendedor. Desmarcar um vendedor refaz a divisão e avisa o que falta. |
## 4. Verificação com serviços reais

Rodam no projeto Supabase depois de P2. Toda gravação acontece dentro de uma transação desfeita no fim.

| ID | Cobre | Comportamento e critério de aceite |
| --- | --- | --- |
| SMK-01 | RNF-08 | A conexão pelo pooler de transação (porta 6543, `prepare` desligado) lê as 9 tabelas. Registra o tempo de resposta. |
| SMK-02 | RNF-08 | Um lote real grava e é lido de volta, com `numero` `P1` e acentos intactos, e é desfeito no fim. Registra o tempo de resposta. |
| SMK-03 | RNF-09 | Pela API REST do Supabase com a chave `anon`, nenhuma das 9 tabelas é lida nem gravada. |
| SMK-04 | RNF-01, RNF-02, RNF-03 | Na aplicação publicada, uma busca real responde com o cabeçalho de cache, e a exportação gera PNG com imagens reais do CDN. |

## 5. Rastreabilidade

### Requisito → testes

| Requisito | Testes |
| --- | --- |
| RF-01 | E2E-03, CT-06, CT-07 |
| RF-02 | UT-07, E2E-04 |
| RF-03 | UT-35, UT-36, E2E-05 |
| RF-04 | UT-02, UT-03, UT-04, E2E-01, E2E-02, CT-06, CT-07, CT-08, CT-13 |
| RF-05 | UT-39, E2E-06, E2E-08, CT-14 |
| RF-06 | UT-08, E2E-07 |
| RF-07 | UT-24, UT-40, E2E-09, CT-15 |
| RF-08 | UT-25, UT-26, E2E-09, E2E-10, CT-15 |
| RF-09 | UT-05, E2E-11, CT-09, CT-11 |
| RF-10 | UT-06, E2E-12, CT-10 |
| RF-11 | UT-02, E2E-12, E2E-13, CT-08, CT-10 |
| RF-12 | UT-37, E2E-14, CT-16 |
| RF-13 | UT-13, E2E-15, CT-17 |
| RF-14 | UT-14, E2E-16, CT-18 |
| RF-15 | UT-14, UT-34, E2E-16, CT-18 |
| RF-16 | UT-15, UT-20, E2E-17, CT-19 |
| RF-17 | UT-16, UT-17, UT-20, UT-38, E2E-18, CT-19 |
| RF-18 | UT-16, UT-17, E2E-19 |
| RF-19 | UT-18, UT-19, E2E-20, CT-19 |
| RF-19a | UT-57, CT-22 |
| RF-20 | UT-09, UT-10, E2E-21, CT-20 |
| RF-21 | UT-11, E2E-22, CT-20 |
| RF-22 | UT-12, E2E-23, CT-12 |
| RF-23 | E2E-24 |
| RF-24 | E2E-24, E2E-25 |
| RF-25 | UT-29, E2E-26, E2E-27, CT-21 |
| RF-25a | UT-28, UT-29, E2E-26, E2E-27, CT-21 |
| RF-26 | E2E-28, CT-05 |
| RF-27 | E2E-29 |
| RNF-01 | UT-27, UT-48, SMK-04 |
| RNF-02 | UT-46, UT-47, E2E-24, SMK-04 |
| RNF-03 | UT-47, E2E-24, E2E-25, SMK-04 |
| RNF-04 | UT-39, UT-48, E2E-30 |
| RNF-05 | UT-21, UT-22, UT-23, UT-31, UT-33 |
| RNF-06 | E2E-35, CT-04 |
| RNF-07 | E2E-36, E2E-37 |
| RNF-08 | UT-31, UT-32, UT-33, UT-35, UT-40, UT-41, UT-42, UT-45, UT-51, UT-56, E2E-28, E2E-31, E2E-32, E2E-33, E2E-39, SMK-01, SMK-02, CT-02, CT-03 |
| RNF-09 | UT-32, UT-43, UT-44, UT-53, E2E-38, SMK-03 |

### Tarefa → testes que deve fazer passar

| Tarefa | Testes |
| --- | --- |
| 00-setup | Nenhum. Entrega a infraestrutura e a verificação do banco de teste. |
| 01-suite-de-testes | Escreve todos os IDs deste documento, inclusive os CT-xx. |
| 02-regras-de-negocio | UT-01, UT-02, UT-03, UT-04, UT-05, UT-06, UT-07, UT-08, UT-09, UT-10, UT-11, UT-12, UT-13, UT-14, UT-15, UT-16, UT-17, UT-18, UT-19, UT-20, UT-21, UT-22, UT-23 |
| 03-banco-e-servidor | UT-31, UT-32, UT-33, UT-34, UT-35, UT-36, UT-37, UT-38, UT-39, UT-40, UT-43, UT-44, UT-45, UT-51, UT-53, UT-56, E2E-38, SMK-01, SMK-02, SMK-03 |
| 04-estrutura-e-temas | UT-41, UT-42, E2E-28, E2E-31, E2E-35, CT-01, CT-02, CT-03, CT-04, CT-05 |
| 05-decks-e-listas | E2E-01, E2E-02, E2E-03, E2E-04, E2E-05, E2E-11, E2E-12, E2E-13, E2E-32, E2E-33, E2E-34, E2E-39, CT-06, CT-07, CT-08, CT-09, CT-10, CT-11, CT-12, CT-13 |
| 06-busca-e-importacao | UT-24, UT-25, UT-26, UT-27, UT-48, E2E-06, E2E-07, E2E-08, E2E-09, E2E-10, E2E-30, CT-14, CT-15 |
| 07-vendedores-e-referencias | E2E-14, E2E-15, E2E-16, CT-16, CT-17, CT-18 |
| 08-comparacao | UT-57, E2E-17, E2E-18, E2E-19, E2E-20, CT-19, CT-22 |
| 09-criar-lista | E2E-21, E2E-22, E2E-23, CT-20 |
| 10-exportacao | UT-28, UT-29, UT-46, UT-47, E2E-24, E2E-25, E2E-26, E2E-27, CT-21 |
| 11-acabamento | E2E-29, E2E-36, E2E-37, E2E-40, SMK-04 |
