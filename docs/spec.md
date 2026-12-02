# Card Wish List: especificação de requisitos

Gerenciador de decks e listas de cartas, com acompanhamento do que já foi obtido e comparação de preços entre vendedores. A primeira versão atende somente Disney Lorcana, usando a API Lorcast.

Protótipo visual: [`design/index.html`](../design/index.html).

## 1. Conceitos

| Termo | Significado |
| --- | --- |
| **Carta** | Item do catálogo Lorcast, identificado pelo `id` da API. Nome + versão (ex.: "Elsa - Ice Surfer"). |
| **Deck** | Conjunto nomeado de cartas com quantidade, em que se acompanha quantas cópias já foram obtidas. |
| **Lista** | Conjunto nomeado de cartas com quantidade, sem acompanhamento de obtidas. Pode ter vindo de um deck, como uma want list. Novos tipos de lista devem poder entrar sem reescrever as funções comuns. |
| **Obtida** | Quantas cópias de uma carta de um deck já foram conseguidas. |
| **Falta** | `quantidade - obtida`, nunca menor que zero. |
| **Vendedor** | Local de compra (loja, pessoa, grupo). |
| **Oferta** | Um vendedor oferece uma carta: valor unitário e quantidade disponível. |
| **Referência** | Valor unitário informado pelo usuário para uma carta, com a data da última alteração. |
| **Pacote** | Conjunto de cartas e quantidades comparado em bloco, com frete. |

## 2. Requisitos funcionais

### Decks e Listas

Decks e Listas são módulos separados, cada um com sua tela na navegação. Os requisitos abaixo valem para os dois, exceto onde indicado.

- **RF-01 Criar.** Em cada módulo, o usuário informa o nome e cria um deck ou uma lista vazia.
- **RF-02 Atualizar.** É possível renomear o deck ou a lista, alterar a quantidade de uma carta e remover uma carta.
- **RF-03 Deletar.** Pede confirmação citando o nome. Apagar um deck não apaga as listas criadas a partir dele.
- **RF-04 Visão de cada módulo.** O módulo Decks é a tela inicial e mostra, para cada deck, o total de cartas, quantas foram obtidas e quantas faltam. O módulo Listas mostra, para cada lista, o total de cartas, o deck de origem e quantas cartas estão sem oferta.

### Busca e importação

- **RF-05 Buscar por nome.** A busca consulta a API Lorcast, mostra imagem, nome, versão, coleção e custo, e adiciona a carta ao deck, à lista ou ao pacote escolhido.
- **RF-06 Carta repetida.** Adicionar uma carta que já está na lista soma à quantidade existente, sem criar outra linha.
- **RF-07 Importar de texto.** O usuário cola uma lista com uma carta por linha, no formato `4 Mickey Mouse - Brave Little Tailor`.
- **RF-08 Revisão da importação.** Antes de salvar, cada linha aparece como: encontrada, ambígua (o usuário escolhe a versão) ou não encontrada (o usuário corrige ou descarta). Nenhuma linha é descartada em silêncio.

### Visualização e progresso

- **RF-09 Ver as cartas.** Decks e listas podem ser vistos em grade de imagens e em tabela. Nos decks, há filtro por "todas", "faltam" e "completas".
- **RF-10 Indicar obtidas.** Para cada carta de um deck, o usuário informa quantas cópias já tem, de 0 até a quantidade no deck.
- **RF-11 Mostrar o progresso.** O deck mostra o total obtido e o total que falta, e a interface destaca as cartas incompletas. Os totais vêm sempre da soma das linhas.

### Vendedores e ofertas

- **RF-12 Cadastrar vendedor.** O usuário cria, edita e remove vendedores. O vendedor tem nome e um frete padrão, que é opcional.
- **RF-13 Registrar oferta.** Para uma carta que falta, o usuário registra local, valor unitário e quantidade disponível. Uma carta pode ter várias ofertas.

### Valores de referência

- **RF-14 Definir referência.** O usuário informa o valor de referência de uma carta em uma lista própria, com busca.
- **RF-15 Data da alteração.** Ao mudar o valor, o sistema salva a data e a hora da alteração e as mostra na lista. Salvar o mesmo valor não muda a data.

### Comparação de preços

- **RF-16 Comparar por carta.** Para cada carta, a tela mostra as ofertas dos vendedores ao lado da referência, com a diferença em valor e em percentual.
- **RF-17 Pacote de comparação.** O usuário monta um pacote com um conjunto de cartas. A tela compara o total do pacote em cada vendedor com o total de referência.
- **RF-18 Frete do pacote.** Cada pacote aceita um valor de frete para cada vendedor e outro para a referência. Os totais comparados incluem o frete.
- **RF-19 Cobertura do pacote.** Se um vendedor não oferece todas as cartas ou quantidades do pacote, a comparação informa o que falta. Esse vendedor não aparece como o mais barato sem esse aviso.
- **RF-19a Divisão entre vendedores.** A tela mostra a combinação de vendedores com o menor total para o pacote, contando um frete por vendedor usado, e o que comprar em cada um. O usuário escolhe quais vendedores entram. Se todos juntos não cobrem o pacote, a tela informa quantas cartas faltam.

### Criar lista a partir de um deck

- **RF-20 Botão "Criar lista".** No deck, o botão abre um modal com o nome da lista, que pode ser alterado, e a origem das cartas: só as cartas que faltam, usando a quantidade que falta, ou todas as cartas do deck. "Só as cartas que faltam" vem marcada por padrão, e fica indisponível quando não falta nenhuma.
- **RF-21 Lista por seleção.** O usuário também pode selecionar cartas do deck e abrir o mesmo modal, com a opção "Cartas selecionadas" marcada. Cada carta entra com a quantidade que falta ou, se estiver completa, com a quantidade do deck.
- **RF-22 Independência.** A lista guarda de qual deck veio, mas é independente. Mudanças posteriores no deck não a alteram.

### Exportação

- **RF-23 Exportar como imagem.** Qualquer deck ou lista pode ser exportado como imagem contendo a imagem de cada carta e sua quantidade.
- **RF-24 Baixar ou copiar.** A imagem pode ser baixada como arquivo ou copiada para a área de transferência.
- **RF-25 Colunas da grade.** O usuário altera a quantidade de colunas da grade, e a prévia acompanha a mudança. A imagem exportada é igual à prévia.
- **RF-25a Formato da imagem.** A imagem tem fundo em degradê (laranja para cinza-azulado), sem título, com as cartas em grade. Cada carta mostra a quantidade (`4x`) em uma etiqueta preta no canto superior direito. As colunas são ajustadas com os botões `-` e `+`, de 2 a 12, começando em 8.

### Interface

- **RF-26 Temas.** O usuário alterna entre temas, e a escolha continua salva ao reabrir a aplicação.
- **RF-27 Responsivo.** Todas as funções ficam disponíveis no celular, sem rolagem horizontal da página.

## 3. Requisitos não funcionais

- **RNF-01 Uso da API.** Respeitar o intervalo de 50 a 100 ms entre requisições e manter dados em cache por pelo menos 24 horas, como pede a documentação da Lorcast. Na importação, as buscas são feitas em sequência, não em paralelo.
- **RNF-02 Imagens na exportação.** O CDN `cards.lorcast.io` não envia cabeçalho CORS (verificado em 03/11/2026), o que impede desenhar as imagens em um `<canvas>` e gerar o arquivo. A exportação precisa de um proxy de imagens no mesmo domínio da aplicação. Por isso, a aplicação não pode ser 100% estática.
- **RNF-03 Formato das imagens.** As imagens são servidas em AVIF. A imagem exportada deve ser PNG, que é o formato aceito na área de transferência dos navegadores.
- **RNF-04 Falha da API.** Se a API estiver indisponível, as listas já salvas continuam abrindo e a busca mostra o erro com opção de tentar de novo.
- **RNF-05 Valores.** Valores monetários são guardados em centavos, para que os totais não acumulem erro de arredondamento.
- **RNF-06 Atribuição.** O rodapé ou a tela "Sobre" informa que a aplicação não é publicada nem aprovada pela Disney ou pela Ravensburger. A aplicação não cobra pelo acesso ao conteúdo, seguindo o Community Code Policy citado pela Lorcast.
- **RNF-07 Acessibilidade.** Todos os controles funcionam pelo teclado, têm nome acessível e contraste mínimo de 4.5:1 em todos os temas.
- **RNF-08 Armazenamento.** Os dados ficam em um banco Postgres no Supabase (plano gratuito), acessado só pelo servidor do RNF-02 com o ORM Drizzle. As tabelas e colunas seguem as abas de [`modelo-planilha.xlsx`](modelo-planilha.xlsx). A tinta e o tema continuam salvos no próprio aparelho.
- **RNF-09 Acesso ao banco.** O navegador nunca fala com o Supabase. A conexão (`DATABASE_URL`) fica só no servidor, e todas as tabelas têm RLS ligado sem políticas, o que bloqueia a API pública que o Supabase cria para o projeto.

## 4. Fora do escopo desta versão

- Outros jogos de cartas além de Lorcana.
- Validação das regras de deck (60 cartas, 4 cópias, 2 tintas).
- Compra dentro da aplicação ou busca automática de preços em lojas.
- Histórico de valores de referência: somente o valor atual e a data da última alteração são guardados.

## 5. Decisões em aberto

| # | Pergunta | Suposição usada no protótipo |
| --- | --- | --- |
| 1 | Os dados ficam só no aparelho ou sincronizam entre celular e computador? | Decidido: sincronizam pelo banco no Supabase (RNF-08). |
| 2 | "Obtidas" pertence a cada deck ou é uma coleção única? Se eu tenho 4 Elsas, elas contam para todos os decks? | Pertence a cada deck, como descrito nos requisitos. |
| 3 | Moeda das comparações? A API só traz preços em dólar. | Tudo em reais, com a referência digitada à mão. O preço em dólar não é usado. |
| 4 | Versões foil/normal e coleções diferentes da mesma carta contam como cartas diferentes? | Cada `id` da API é uma carta. Foil não é diferenciado. |
| 5 | Comprar de uma lista deve atualizar "obtidas" no deck de origem? | Não, por causa do RF-22. |
| 6 | O pacote pode dividir as cartas entre vendedores para achar o menor custo? | Decidido em 02/12/2026: sim (RF-19a). A comparação de cada vendedor como compra única continua na tela. |
| 7 | Onde os dados são gravados? | Decidido em 05/11/2026: Postgres no Supabase com Drizzle, pelo servidor do RNF-02 (RNF-08, RNF-09). Substitui a planilha com Apps Script. |
