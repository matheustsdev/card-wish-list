// Layout da imagem exportada (RF-25, RF-25a). Puro: o mesmo resultado desenha a prévia e o PNG.
// Medidas em pixels da imagem final, na proporção do protótipo (.sheet e .sheet-grid em design/index.html).

export const COLUNAS = { min: 2, max: 12, inicial: 8 } as const

const CARTA = 200 // largura de cada carta; a altura sai da proporção 5:7
const ESPACO = 8
const MARGEM = 16
const FONTE = 20
const RECUO = 10 // espaço interno da etiqueta, dos lados

export type Etiqueta = { x: number; y: number; largura: number; altura: number; texto: string; fonte: number }
export type Posicao = { x: number; y: number; largura: number; altura: number; etiqueta: Etiqueta }
export type Layout = { largura: number; altura: number; titulo: null; raio: number; cartas: Posicao[] }

export const ajustarColunas = (atual: number, passo: number) => Math.min(COLUNAS.max, Math.max(COLUNAS.min, atual + passo))

export function calcularLayout({ colunas, quantidades }: { colunas: number; quantidades: number[] }): Layout {
  const altura = Math.round((CARTA * 7) / 5)
  const linhas = Math.ceil(quantidades.length / colunas)
  const cartas = quantidades.map((q, n) => {
    const x = MARGEM + (n % colunas) * (CARTA + ESPACO)
    const y = MARGEM + Math.floor(n / colunas) * (altura + ESPACO)
    const texto = `${q}x`
    // Largura estimada pelo número de caracteres: o layout não depende do canvas para medir texto.
    const largura = Math.ceil(texto.length * FONTE * 0.62) + RECUO * 2
    return { x, y, largura: CARTA, altura, etiqueta: { x: x + CARTA - largura, y, largura, altura: Math.round(FONTE * 1.5), texto, fonte: FONTE } }
  })
  return {
    largura: MARGEM * 2 + colunas * CARTA + (colunas - 1) * ESPACO,
    altura: MARGEM * 2 + Math.max(0, linhas * altura + (linhas - 1) * ESPACO),
    titulo: null,
    raio: 8,
    cartas,
  }
}
