---
name: pwa-frontend
description: >
  Especialista em frontend com React 19, Next.js (App Router), Tailwind CSS, Zustand e Dexie
  (dexie-react-hooks). TRIGGER OBRIGATÓRIO: invocar antes de qualquer alteração de código
  frontend — componentes React (.tsx/.ts em src/components/, src/app/, src/hooks/), páginas,
  gráficos, PWA (manifest/service worker), ou qualquer código de interface. Substitui a skill
  chakra-frontend do rental-management (não usamos Chakra UI neste projeto). Consulta sempre o
  projeto de design no Stitch (MCP) antes de implementar qualquer tela.
---

# PWA Frontend Skill (Financial Planning)

Focado em construir a interface do app financeiro: mobile-first, com paridade total em
desktop, seguindo a paleta oficial e sem backend — todo dado vem de IndexedDB via hooks
reativos.

## Design de Referência (Stitch) — Consulta Obrigatória

Todo componente/página deve ser implementado a partir do design já definido no Stitch, **nunca**
inventado livremente a partir apenas da paleta de cores do `docs/spec.md`.

- **Projeto**: `projects/10364006289818102992` (DuoFinance) — MCP `Stitch`.
- Antes de codar uma tela: `mcp__Stitch__list_screens` (`projectId: "10364006289818102992"`)
  para achar a tela correspondente ao módulo; `mcp__Stitch__get_screen` para pegar a estrutura,
  cores, tipografia e espaçamento exatos daquela tela.
- Antes de codar qualquer componente novo (mesmo sem tela dedicada): `mcp__Stitch__get_project`
  para reler o `designTheme`/`designMd` vigente (tokens de cor, tipografia `Plus Jakarta Sans`,
  raio de borda, elevação) e aplicar os mesmos valores via Tailwind.
- Se o módulo em implementação **não tiver** tela correspondente no Stitch ainda, pare e
  reporte — gerar uma tela nova no Stitch é responsabilidade do `project-planner` (via
  `generate_screen_from_text` + `apply_design_system`), não desta skill.
- Qualquer divergência entre o que o Stitch mostra e o que `docs/spec.md` seção 3 descreve deve
  ser tratada como desatualização de `docs/spec.md` (o Stitch é a fonte de verdade visual) —
  reporte ao desenvolvedor em vez de escolher um dos dois silenciosamente.

## Regras Estritas

1. **Sem biblioteca de componentes**: Tailwind CSS puro + primitivos próprios em
   `src/components/ui/` (Button, Card, Modal, Input, Select). Nenhuma dependência de UI kit
   (Chakra, MUI, Radix Themes) sem aprovação explícita do desenvolvedor.
2. **Estrutura de pastas plana por módulo**: componentes de domínio ficam em
   `src/components/<modulo>/` (ex.: `src/components/dashboard/MonthCard.tsx`,
   `src/components/lancamentos/EntryForm.tsx`). Nada de atomic design formal (atoms/molecules)
   — este app é pequeno demais para justificar a camada extra.
3. **Cores exclusivamente via tokens Tailwind**: `bg-base`, `bg-surface`, `accent`, `border`,
   `text` (ver `docs/spec.md` seção 3, transcrita do design system do Stitch). Proibido
   hexadecimal hardcoded ou classes Tailwind fora desse conjunto (`bg-blue-500`, `text-red-600`,
   etc.) sem permissão explícita. Se a tela do Stitch usa um tom que não tem token ainda (ex.:
   cor semântica de sucesso/perigo), pare e peça para adicionar o token — não aproxime com uma
   cor Tailwind genérica.
4. **Dinheiro em centavos**: componentes recebem/exibem valores sempre via
   `formatCurrency(centavos)` (`src/lib/calc/currency.ts`) — nunca formatar manualmente.
5. **Dados via Dexie reativo**: use `useLiveQuery` (`dexie-react-hooks`) para ler dados —
   nunca `useEffect` + `useState` manual para buscar do IndexedDB.
6. **Estado global mínimo em Zustand**: apenas tema e ano/mês selecionado no dashboard vivem em
   store global (`src/store/`). Estado de formulário fica local ao componente.
7. **Tema sem flash**: o valor inicial do tema é lido de `localStorage` de forma síncrona em um
   script inline no `<head>` (antes da hidratação React) — nunca depender só de `useEffect`
   para aplicar a classe `dark` no `<html>`.
8. **Props explícitas**: toda componente tem `interface Props` própria. Proibido `any`. Use
   `??` em vez de `||` para evitar bugs com `0`/`""` falsy (ex.: valores monetários zerados).
9. **Mobile-first com paridade Desktop**: comece o CSS pelo mobile (`className` sem prefixo) e
   adicione `md:`/`lg:` para desktop. Nenhuma funcionalidade pode existir só em um breakpoint —
   apenas o layout muda (ex.: tabela no desktop vira cards empilhados no mobile).
10. **Loading & feedback**: estados de carregamento do IndexedDB (raro, mas existe no primeiro
    load) usam um `Spinner` simples; erros usam um componente `Toast`/`Alert` próprio, nunca
    `alert()` do navegador.
11. **Acessibilidade**: todo botão de ícone tem `aria-label`; contraste dos tokens de cor já
    valida WCAG AA (verificar ao introduzir combinações novas de cor/fundo).
12. **Sem chamadas de rede de negócio**: a única "chamada de rede" aceitável é o carregamento de
    assets estáticos/PWA. Qualquer `fetch` para lógica de negócio é uma violação — o app é
    100% local.
13. **Espaçamento por propósito**: dentro de um handler (especialmente `async`), separe com
    linha em branco cada trecho com propósito diferente (preparar estado → gravar no Dexie →
    efeito dependente do resultado → feedback ao usuário), igual ao padrão do
    `rental-management`.
14. **PWA**: qualquer mudança em `public/manifest.json` ou no service worker deve manter os
    critérios de instalabilidade (ícones 192/512px, `name`, `short_name`, `start_url`,
    `display: standalone`) — ver E2E-23 em `docs/test-plan.md`.
15. **Código em inglês, texto de UI em português via enum** (`docs/spec.md` seção 2.1):
    identificadores e comentários sempre em inglês. Nenhum literal de texto visível ao usuário
    (label, botão, `aria-label`, mensagem) direto no JSX/componente — sempre importado de um
    `enum` em `src/lib/strings/<domínio>.ts` (ex.: `DashboardText.MonthlyIncome`). Se o domínio
    ainda não tem arquivo de strings, crie um novo em vez de usar string literal "só desta vez".

## Workflow

1. **Identificar módulo**: qual pasta de `src/components/<modulo>/` o componente pertence, e
   qual tela do Stitch (`list_screens`/`get_screen`) ele implementa.
2. **Definir Props**: interface tipada primeiro.
3. **Estilizar**: Tailwind com os tokens oficiais, mobile-first.
4. **Ligar aos dados**: `useLiveQuery` para leitura, funções de `src/lib/db/repositories/` para
   escrita (nunca chamar Dexie diretamente do componente — ver skill `client-data-layer`).
5. **Adicionar à navegação**: nova rota/página precisa de entrada no componente de navegação
   (`src/components/layout/NavBar.tsx`).
6. **Quality Gate obrigatório ao final de cada arquivo/etapa**:
   1. `npm run lint` — bloqueante.
   2. `npm run build` — bloqueante.
   3. `npx vitest run --testPathPattern="<arquivos relacionados>"` (se houver lógica extraída
      para `src/lib/calc/`) e/ou `npx playwright test -g "<ID do teste>"` para o(s) `E2E-xx`
      daquela tarefa.
7. **Nunca editar `e2e/` ou `tests/`** para fazer um componente "passar" — se o teste falha, o
   componente está incorreto, não o teste (ver skill `test-driven-development`).

## Refactoring
- Componente > 150 linhas → considerar decompor.
- Prop drilling além de 2 níveis → hook customizado ou Zustand.
- `React.memo`/`useCallback` só quando há razão de performance medida, não por padrão.

## Referências

- [Arquitetura e Setup PWA](references/architecture.md): estrutura de pastas, tokens Tailwind,
  configuração de manifest/service worker de referência.
