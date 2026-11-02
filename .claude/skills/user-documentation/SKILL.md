---
name: user-documentation
description: Cria documentação didática de uma funcionalidade para o casal usuário do app financeiro. Use ao final de uma tarefa que expõe algo novo na interface.
---

# User Documentation Skill (Financial Planning PWA)

Traduz funcionalidades técnicas em um guia prático para o casal que usa o app no dia a dia —
sem jargão técnico, focado em "como usar" e "por que a regra existe".

## Regras de Ouro

1. **Linguagem simples**: evite termos técnicos ("IndexedDB", "componente", "endpoint"). Use
   termos do dia a dia financeiro ("mês", "lançamento", "cartão", "divisão").
2. **Foco no "Como Fazer"**: guia passo a passo, sempre.
3. **Explicação do "Porquê"**: explique a regra de negócio por trás (ex.: "A divisão 50/50
   garante que, no fim do mês, vocês dois tenham gasto o mesmo valor líquido — por isso o app
   sugere uma transferência entre vocês").
4. **Destaques de atenção**: use blocos de aviso para regras críticas (ex.: arredondamento de
   centavos, o que acontece ao excluir uma compra parcelada).

## Estrutura Obrigatória do Arquivo `user-documentation.md`

### 1. 🌟 O que há de novo?
Explicação breve do que a funcionalidade faz e o benefício direto para o casal.

### 2. 📝 Regras de Funcionamento
Regras de negócio em linguagem clara.
- Ex.: "Ao registrar uma compra parcelada, o app divide o valor automaticamente entre os meses
  — vocês não precisam lançar cada parcela manualmente."

### 3. 🚀 Passo a Passo (Como usar)
1. Vá até a tela X.
2. Toque/clique em Y.
3. Preencha os campos A e B.
4. Toque em "Salvar".

### 4. 💡 Dicas e Boas Práticas
Sugestões de uso (ex.: "Cadastre as compras parceladas assim que fizerem a compra, para a
projeção de caixa já refletir o compromisso futuro").

### 5. ⚠️ O que não esquecer
Alertas importantes (ex.: "Excluir uma compra parcelada remove todas as parcelas futuras E
passadas lançadas por ela — os lançamentos manuais não são afetados").

## Tom de Voz
- Acolhedor, como se estivesse explicando para o próprio parceiro/parceira.
- Didático, sem soar condescendente.
- Emojis pontuais para deixar a leitura mais leve, sem exagero.

## Salvar em
`.claude/tasks/<NN-nome-tarefa>/user-documentation.md`
