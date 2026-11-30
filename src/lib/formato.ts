// Valores em reais: leitura e exibição. Centavos inteiros sempre (RNF-05).

// Aceita "1.234,50", "12,5", "12.50", "1.234" (milhar) e "0". Rejeita vírgula com 3 casas, sinal e letras.
const FORMATO = /^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$|^\d+\.\d{1,2}$/
const MILHAR = /^\d{1,3}(?:\.\d{3})+$/

/** Texto digitado vira centavos, ou null se inválido. Com vírgula, o ponto é milhar (D4). */
export const lerValor = (texto: string): number | null => {
  const t = texto.trim()
  if (!FORMATO.test(t)) return null
  let normal = t
  if (t.includes(',')) normal = t.replace(/\./g, '').replace(',', '.')
  else if (MILHAR.test(t)) normal = t.replace(/\./g, '')
  return Math.round(Number(normal) * 100)
}

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const campo = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const formatarReais = (centavos: number) => reais.format(centavos / 100)

/** "1 deck", "2 decks", "1 carta falta", "11 cartas faltam": escolhe a forma pelo número. */
export const plural = (n: number, singular: string, muitos: string) => `${n} ${n === 1 ? singular : muitos}`

// Horário de Brasília: a data guardada é um instante em UTC, e a tela mostra o horário local de São Paulo (RF-15).
const dataSaoPaulo = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})
export const formatarData = (iso: string) => dataSaoPaulo.format(new Date(iso)).replace(', ', ' às ')

/** Valor para preencher um campo de texto: sem "R$", vazio quando não há valor. */
export const valorDeCampo = (centavos: number | null) => (centavos === null ? '' : campo.format(centavos / 100))

/** Nome como aparece em títulos e rótulos: "Maui - Hero to All", ou só o nome quando não há versão. */
export const nomeCompleto = (c: { nome: string; versao: string }) => (c.versao ? `${c.nome} - ${c.versao}` : c.nome)
