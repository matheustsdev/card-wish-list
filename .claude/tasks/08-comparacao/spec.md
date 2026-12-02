# Tarefa 08: Comparação

**Objetivo.** Comparar preços por carta e por pacote, com frete e cobertura.

**Entra.** Tela Comparar: abas de pacote, resposta "mais barato", barras, matriz por carta, fretes editáveis, cobertura, criar e apagar pacote, adicionar carta ao pacote.

**Não entra.** Divisão do pacote entre vendedores (decisão 6 da spec, revista em 02/12/2026: feita depois, no RF-19a).

**Testes.** CT-19, E2E-17 a E2E-20.

**Atenção.** A matriz mostra diferença em valor e percentual (D3). Vendedor incompleto nunca recebe destaque de mais barato.

**Arquivos prováveis.** `src/telas/Comparar.tsx`, `src/components/{BarrasPacote,MatrizPacote}.tsx`.

**Resultado (30/11/2026).**
- Feito: tela `Comparar` em um arquivo só (`src/telas/Comparar.tsx`), com abas, "Mais barato, frete incluso", barras, matriz com valor e percentual (D3), "só N de M", rodapé (Subtotal, Frete editável, Total, Contra a referência, Cobertura), "Novo pacote" (de deck traz o que falta, de lista traz tudo), "Adicionar carta" (reusa o `DialogoBusca` com o pacote como destino) e "Apagar pacote" com confirmação. Ações `criarPacote`, `apagarPacote` e `definirFrete` em `src/lib/dados/acoes.ts`. A conta continua em `compararPacote` (Tarefa 02).
- Decisões de implementação: frete de vendedor vazio remove o frete do pacote e volta ao padrão; frete da referência vazio fica sem valor (soma 0, D7). Pacote novo nasce sem frete de referência. O nome da carta na matriz é texto, sem abrir o diálogo da carta.
- Correção fora da tela: `server/db/ler.ts` passou a ler `pacotes` ordenados por `pacote_id`. Sem ordem, o `UPDATE` do frete movia a linha no Postgres e a aba padrão trocava depois de recarregar (era a falha do E2E-19).
- Passam: CT-19 (16 testes); E2E-17 a E2E-20 no desktop, junto com E2E-06 a E2E-16 e E2E-30 (38 de 38). Celular no marco da 11.
- Verificação: `tsc -b` e `oxlint` limpos; Vitest 312 passam, e as 24 falhas são todas de CT-20, CT-21, UT-28, UT-29, UT-46 e UT-47 (tarefas 09 e 10).
- Achado depois corrigido na Tarefa 11: as outras tabelas também eram lidas sem ordem. A migração `0002` criou a coluna `seq`, e a leitura passou a ordenar por ela, inclusive em `pacotes`.
