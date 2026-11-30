import type { Dados } from '../../src/lib/modelo.ts'

// Exemplo do protótipo (design/index.html, objeto S), com as tabelas e colunas de docs/modelo-planilha.xlsx.
// Os valores de conferência estão em docs/test-plan.md, seção 1.

const CDN = 'https://cards.lorcast.io/card/digital/normal/';

const carta = (carta_id: string, stamp: number, nome: string, versao: string, tinta: string, custo: number, colecao: string, numero: string) =>
  ({ carta_id, nome, versao, colecao, numero, custo, tinta, imagem_url: `${CDN}${carta_id}.avif?${stamp}` });

export const ids = {
  mickey: 'crd_e74ef94562b9440e8dd95ada098728d6',
  maui: 'crd_407bb2a4ff5c4d46b0e4e76cbc2be949',
  prepared: 'crd_a7c6d3aa2de6462f8d205d70a8fcc54f',
  fan: 'crd_0df4378c1d3d40409014b2502a9926b1',
  maleficent: 'crd_331c3ce2f2a74490acc4b2bec16a0ad9',
  merlin: 'crd_760a3c258ef143de8f8e85176c0bfd1d',
  friends: 'crd_f9097c53f99d488aa8685b73ea5a9373',
  elsa: 'crd_096f0a6be34a4134aaa682c768cceeec',
  ursula: 'crd_d7277fc755604989840cc645a4324ba9',
  tinker: 'crd_a77ba07844374c399becfa3d49262642',
  robin: 'crd_b00a7190a315433ebbd327dd79450960',
  stitch: 'crd_1135ff76d7504441942b3f9e9edae58d',
} as const;

type Chave = keyof typeof ids;

const item = (lista_id: string, c: Chave, quantidade: number, obtidas = 0) => ({ lista_id, carta_id: ids[c], quantidade, obtidas });
const oferta = (vendedor_id: string, c: Chave, valor_centavos: number, quantidade: number) => ({ vendedor_id, carta_id: ids[c], valor_centavos, quantidade });
const referencia = (c: Chave, valor_centavos: number, alterado_em: string) => ({ carta_id: ids[c], valor_centavos, alterado_em });
const pacoteItem = (pacote_id: string, c: Chave, quantidade: number) => ({ pacote_id, carta_id: ids[c], quantidade });

export const seed: Dados = {
  cartas: [
    carta(ids.mickey, 1709690747, 'Mickey Mouse', 'Brave Little Tailor', 'Ruby', 8, 'The First Chapter', '115'),
    carta(ids.maui, 1709690747, 'Maui', 'Hero to All', 'Ruby', 5, 'The First Chapter', '114'),
    carta(ids.prepared, 1709690747, 'Be Prepared', '', 'Ruby', 7, 'The First Chapter', '128'),
    carta(ids.fan, 1709690747, 'Fan the Flames', '', 'Ruby', 1, 'The First Chapter', '131'),
    carta(ids.maleficent, 1755540812, 'Maleficent', 'Monstrous Dragon', 'Ruby', 9, 'Fabled', '108'),
    carta(ids.merlin, 1709690747, 'Merlin', 'Goat', 'Amethyst', 4, 'Rise of the Floodborn', '51'),
    carta(ids.friends, 1709690747, 'Friends on the Other Side', '', 'Amethyst', 3, 'The First Chapter', '64'),
    carta(ids.elsa, 1755741240, 'Elsa', 'Spirit of Winter', 'Amethyst', 8, 'Fabled', '43'),
    carta(ids.ursula, 1716052430, 'Ursula', 'Sea Witch Queen', 'Amethyst', 7, "Ursula's Return", '58'),
    carta(ids.tinker, 1755541334, 'Tinker Bell', 'Giant Fairy', 'Steel', 6, 'Fabled', '188'),
    carta(ids.robin, 1755541182, 'Robin Hood', 'Unrivaled Archer', 'Sapphire', 6, 'Fabled', '162'),
    carta(ids.stitch, 1755540091, 'Stitch', 'Rock Star', 'Amber', 6, 'Fabled', '3'),
  ],
  listas: [
    { lista_id: 'rubi', nome: 'Rubi e Ametista', tipo: 'deck', origem_lista_id: null },
    { lista_id: 'sabado', nome: 'Testes de sábado', tipo: 'deck', origem_lista_id: null },
    { lista_id: 'lendarias', nome: 'Lendárias que faltam', tipo: 'want', origem_lista_id: 'rubi' },
  ],
  itens: [
    item('rubi', 'mickey', 2, 2), item('rubi', 'maui', 3, 1), item('rubi', 'prepared', 2, 0),
    item('rubi', 'fan', 4, 4), item('rubi', 'maleficent', 2, 0), item('rubi', 'merlin', 4, 3),
    item('rubi', 'friends', 4, 2), item('rubi', 'elsa', 1, 0), item('rubi', 'ursula', 2, 1),
    item('sabado', 'tinker', 4, 4), item('sabado', 'robin', 3, 3), item('sabado', 'stitch', 2, 2),
    item('lendarias', 'maleficent', 2), item('lendarias', 'elsa', 1), item('lendarias', 'ursula', 1),
  ],
  vendedores: [
    { vendedor_id: 'bazar', nome: 'Bazar do Capitão', frete_padrao_centavos: 1850 },
    { vendedor_id: 'emporio', nome: 'Empório Arcano', frete_padrao_centavos: 2200 },
    { vendedor_id: 'grupo', nome: 'Grupo de trocas do bairro', frete_padrao_centavos: 0 },
  ],
  ofertas: [
    oferta('bazar', 'maui', 3100, 2), oferta('bazar', 'prepared', 8200, 2), oferta('bazar', 'maleficent', 22500, 2),
    oferta('bazar', 'merlin', 750, 1), oferta('bazar', 'friends', 1100, 2), oferta('bazar', 'elsa', 26000, 1),
    oferta('bazar', 'ursula', 15500, 1),
    oferta('emporio', 'maui', 3900, 2), oferta('emporio', 'prepared', 9500, 2), oferta('emporio', 'maleficent', 25900, 2),
    oferta('emporio', 'merlin', 900, 1), oferta('emporio', 'friends', 1300, 2), oferta('emporio', 'elsa', 29500, 1),
    oferta('emporio', 'ursula', 16900, 1),
    oferta('grupo', 'maui', 2800, 2), oferta('grupo', 'merlin', 600, 1), oferta('grupo', 'friends', 900, 1),
  ],
  // Horários do protótipo, sem fuso: lidos como horário de São Paulo (-03:00).
  referencias: [
    referencia('mickey', 15000, '2026-10-28T19:12-03:00'), referencia('maui', 3500, '2026-10-28T19:14-03:00'),
    referencia('prepared', 9000, '2026-10-12T21:03-03:00'), referencia('fan', 900, '2026-09-30T20:40-03:00'),
    referencia('maleficent', 24000, '2026-11-01T10:22-03:00'), referencia('merlin', 800, '2026-10-12T21:05-03:00'),
    referencia('friends', 1200, '2026-10-12T21:06-03:00'), referencia('elsa', 28000, '2026-11-01T10:25-03:00'),
    referencia('ursula', 16000, '2026-11-01T10:26-03:00'), referencia('tinker', 7000, '2026-08-19T18:50-03:00'),
    referencia('stitch', 6500, '2026-08-19T18:52-03:00'),
  ],
  pacotes: [
    { pacote_id: 'p1', nome: 'Tudo que falta no Rubi e Ametista', frete_referencia_centavos: 2500 },
    { pacote_id: 'p2', nome: 'Só as lendárias', frete_referencia_centavos: 2500 },
  ],
  pacote_itens: [
    pacoteItem('p1', 'maui', 2), pacoteItem('p1', 'prepared', 2), pacoteItem('p1', 'maleficent', 2),
    pacoteItem('p1', 'merlin', 1), pacoteItem('p1', 'friends', 2), pacoteItem('p1', 'elsa', 1), pacoteItem('p1', 'ursula', 1),
    pacoteItem('p2', 'maleficent', 2), pacoteItem('p2', 'elsa', 1), pacoteItem('p2', 'ursula', 1),
  ],
  // Sem frete por vendedor no protótipo: vale o frete padrão de cada vendedor.
  pacote_fretes: [],
};

