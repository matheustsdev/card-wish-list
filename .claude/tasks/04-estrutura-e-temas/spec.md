# Tarefa 04: Estrutura e temas

**Objetivo.** A casca da aplicação, igual ao protótipo, com os dados carregados e a fila de gravação.

**Entra.** Barra lateral e navegação inferior, rotas (`/`, `/listas`, `/lista/[id]`, `/comparar`, `/referencias`, `/vendedores`), seletor de tema e tinta sem piscar ao abrir, rodapé com a atribuição, contexto de dados, fila de gravação otimista, tela de erro de leitura, avisos (toast), diálogo base com `<dialog>`.

**Não entra.** Conteúdo dos módulos. Gaveta de configuração: saiu com a planilha (D8).

**Testes.** CT-01 a CT-05, UT-41, UT-42, E2E-28, E2E-31, E2E-35.

**Atenção**
- Falha de leitura nunca pode parecer banco vazio. O usuário criaria dados por cima achando que perdeu tudo.
- Banco pausado por inatividade (plano gratuito) é um caso de falha de leitura, com mensagem própria.

**Arquivos prováveis.** `src/App.tsx`, `src/components/{Navegacao,Tema,Dialogo,Aviso}.tsx`, `src/lib/dados/{contexto.tsx,fila.ts}`.

**Resultado (29/11/2026).**
- Feito: `src/lib/dados/fila.ts` (UT-41 e UT-42), `contexto.tsx` e `contextoValor.ts` (carga de `/api/dados`, estado carregando, erro ou pronto), `src/lib/avisoContexto.ts` e `src/lib/rota.tsx` (módulos e roteamento pelo histórico, sem biblioteca), e os componentes `Navegacao`, `Tema`, `Dialogo` e `Aviso`. A `App.tsx` monta a casca.
- Passam: CT-01 (exceto o terceiro teste), CT-02, CT-03, CT-04 e CT-05; UT-41 e UT-42; E2E-28, E2E-35 e E2E-38.
- Ressalva: o conteúdo dos módulos é provisório ("Este módulo chega nas próximas tarefas"). Por isso o terceiro teste do CT-01 e a última linha do E2E-31 (link "Rubi e Ametista") só passam com a Tarefa 05. As partes de E2E-31 que tratam da tela passam.
- Ajuste: o input do seletor de tema passou a cobrir o rótulo inteiro (`.opt input`). Antes, a bolinha de cor interceptava o clique do Playwright e travava o E2E-28.
- Ainda sem uso: `Dialogo` e `useAviso` estão prontos para as tarefas seguintes, e o botão de busca ainda não faz nada (Tarefa 06).
