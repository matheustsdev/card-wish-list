# Tarefa 10: Exportação

**Objetivo.** Exportar qualquer deck ou lista como PNG, para baixar ou copiar.

**Entra.** `GET /api/imagem` restrita a `cards.lorcast.io`, desenho em `<canvas>` como prévia e como arquivo final, colunas de 2 a 12, baixar, copiar.

**Não entra.** Biblioteca de captura de tela, conversão de imagem no servidor. O navegador decodifica o AVIF e o `canvas` gera o PNG.

**Testes.** CT-21, UT-28, UT-29, UT-46, UT-47, E2E-24 a E2E-27.

**Atenção**
- Sem a restrição de host, o proxy vira um SSRF aberto. A checagem compara a URL já interpretada, nunca um prefixo de texto, e não segue redirecionamentos para fora.
- A cópia precisa rodar dentro do clique: passar uma `Promise` para `ClipboardItem`, o que o Safari exige.
- O `<canvas>` precisa de nome acessível descrevendo as cartas.

**Arquivos prováveis.** `server/rotas/imagem.ts`, `src/lib/exportar/{layout,desenhar}.ts`, `src/components/DialogoExportar.tsx`.

**Resultado (30/11/2026).**
- Feito: rota `GET /api/imagem` em `server/app.ts`, junto das outras rotas (aceita só `https://cards.lorcast.io` sem porta nem usuário, comparando a URL interpretada; `redirect: 'manual'`; resposta que não é imagem ou erro do CDN vira 502; cache de 24 h). `src/lib/exportar/layout.ts` (puro: colunas de 2 a 12, cartas 5:7, etiqueta no canto superior direito, sem título) e `desenhar.ts` (degradê do protótipo, cartas com cantos arredondados, etiqueta preta com texto branco, PNG tirado do próprio canvas da prévia). `DialogoExportar` com colunas, prévia (`role="img"` com as cartas no nome acessível), "Baixar PNG" e "Copiar imagem" (`ClipboardItem` recebe a Promise dentro do clique). Botão "Exportar imagem" ligado em `Lista.tsx`.
- Decisões de implementação: as imagens carregam uma vez ao abrir; mudar as colunas só redesenha. O número de colunas usa `<span>` e não `<output>`, porque `<output>` tem papel `status` e competia com os avisos (E2E-25).
- Teste alterado com aprovação: E2E-26 passou a usar `click({ force: true })` nos dois laços. Os 7 e 11 cliques continuam; o último bate no botão já desabilitado e prova que o limite segura. Antes, o Playwright esperava o botão habilitar e estourava o tempo. ID e critério não mudaram.
- Passam: UT-28, UT-29, UT-46, UT-47, CT-21; E2E-24 a E2E-27 no desktop, junto com E2E-01 a E2E-05, E2E-11 a E2E-15, E2E-21 a E2E-23, E2E-32 a E2E-34 e E2E-39 (42 de 42). Celular no marco da 11.
- Verificação: `tsc -b` e `oxlint` limpos; Vitest 348 de 348.
