// Alturas musicais: grafia (passo + alteração + oitava), MIDI e nomes em português.
//
// Uma altura é { passo, alter, oitava }:
//   passo  0..6 = DÓ RÉ MI FÁ SOL LÁ SI (C D E F G A B)
//   alter  -2..2 (bemóis negativos, sustenidos positivos)
//   oitava índice científico (DÓ central = C4 = oitava 4)
//
// Convenção do caderno de flauta (modelo impresso): a oitava 4 não leva sufixo
// e o sufixo é sempre "oitava - 1". Assim SI = B4, DÓ4 = C5, SOL4 = G5, DÓ5 = C6,
// SOL2 = G3 (útil na clarineta e na mão esquerda do teclado). "DÓ3" é aceito
// como sinônimo de "DÓ".

export const LETRAS = ["C", "D", "E", "F", "G", "A", "B"];
export const NOMES_PT = ["DÓ", "RÉ", "MI", "FÁ", "SOL", "LÁ", "SI"];
export const SEMITONS = [0, 2, 4, 5, 7, 9, 11];

/** Nomes sem acento, como aparecem depois de normalizar o texto digitado. */
export const NOMES_BUSCA = ["DO", "RE", "MI", "FA", "SOL", "LA", "SI"];

export function altura(passo, alter = 0, oitava = 4) {
  return { passo, alter, oitava };
}

export function midiDe({ passo, alter, oitava }) {
  return 12 * (oitava + 1) + SEMITONS[passo] + alter;
}

export function mesmaAltura(a, b) {
  return a.passo === b.passo && a.alter === b.alter && a.oitava === b.oitava;
}

const SUFIXO_ACIDENTE = { "-2": "bb", "-1": "b", 0: "", 1: "#", 2: "##" };

/**
 * Nome no padrão do caderno: "DÓ4", "SOL#", "SIb".
 * O bemol fica minúsculo ("SIb"), como no modelo.
 */
export function nomePt({ passo, alter, oitava }) {
  const sufixo = oitava === 4 ? "" : String(oitava - 1);
  return NOMES_PT[passo] + SUFIXO_ACIDENTE[alter] + sufixo;
}

/** Sufixo digitado → oitava científica ("" → 4, "4" → 5, "2" → 3). */
export function oitavaDoSufixo(sufixo) {
  if (sufixo === "" || sufixo == null) return 4;
  return Number(sufixo) + 1;
}

/** Nome em letras para VexFlow/MusicXML: "c/5". */
export function chaveVexflow({ passo, oitava }) {
  return `${LETRAS[passo].toLowerCase()}/${oitava}`;
}

/** Posição diatônica absoluta (para comparar alturas no pentagrama). */
export function posicaoDiatonica({ passo, oitava }) {
  return oitava * 7 + passo;
}

/**
 * Transpõe uma altura por um intervalo { passos, semitons }, preservando a grafia
 * (ex.: SI + 2ª maior = DÓ#, não RÉb).
 */
export function transporAltura(a, { passos, semitons }) {
  const pos = posicaoDiatonica(a) + passos;
  const oitava = Math.floor(pos / 7);
  const passo = ((pos % 7) + 7) % 7;
  const natural = midiDe({ passo, alter: 0, oitava });
  const alter = midiDe(a) + semitons - natural;
  return { passo, alter, oitava };
}

// Ordem das alterações da armadura.
const ORDEM_SUSTENIDOS = [3, 0, 4, 1, 5, 2, 6]; // FÁ DÓ SOL RÉ LÁ MI SI
const ORDEM_BEMOIS = [6, 2, 5, 1, 4, 0, 3]; // SI MI LÁ RÉ SOL DÓ FÁ

/** Alteração que a armadura (em quintas: +2 = 2 sustenidos) dá a cada passo. */
export function alteracoesDaArmadura(quintas) {
  const alt = [0, 0, 0, 0, 0, 0, 0];
  if (quintas > 0) ORDEM_SUSTENIDOS.slice(0, quintas).forEach((p) => (alt[p] = 1));
  if (quintas < 0) ORDEM_BEMOIS.slice(0, -quintas).forEach((p) => (alt[p] = -1));
  return alt;
}

const TONICAS_MAIORES = ["Cb", "Gb", "Db", "Ab", "Eb", "Bb", "F", "C", "G", "D", "A", "E", "B", "F#", "C#"];
const TONICAS_PT = ["DÓb", "SOLb", "RÉb", "LÁb", "MIb", "SIb", "FÁ", "DÓ", "SOL", "RÉ", "LÁ", "MI", "SI", "FÁ#", "DÓ#"];

/** Nome da tonalidade maior em letras (para VexFlow): 2 → "D". */
export function tonalidadeLetras(quintas) {
  return TONICAS_MAIORES[quintas + 7];
}

/** Nome da tonalidade em português: -1 → "FÁ maior". */
export function tonalidadePt(quintas) {
  return `${TONICAS_PT[quintas + 7]} maior`;
}

/** Tônica da tonalidade (altura na oitava 4). */
export function tonicaDe(quintas) {
  const nome = TONICAS_MAIORES[quintas + 7];
  const passo = LETRAS.indexOf(nome[0]);
  const alter = nome.length > 1 ? (nome[1] === "#" ? 1 : -1) : 0;
  return { passo, alter, oitava: 4 };
}

/** Quintas da tonalidade que fica a `semitons` de distância, com menos acidentes. */
export function armaduraTransposta(quintas, semitons) {
  const s = ((semitons % 12) + 12) % 12;
  let q = quintas + 7 * s;
  q = ((q % 12) + 12) % 12; // 0..11
  if (q > 6) q -= 12; // -5..6
  if (q === 6 && quintas < 0) q = -6;
  return q;
}

/**
 * Intervalo (passos + semitons) que leva a tonalidade `de` à tonalidade `para`,
 * deslocando `semitons` no total (positivo sobe).
 */
export function intervaloEntreTonalidades(de, para, semitons) {
  const t1 = tonicaDe(de);
  const t2 = tonicaDe(para);
  let passos = t2.passo - t1.passo;
  // Ajusta a oitava do passo para acompanhar o sentido dos semitons.
  const aproxPassos = Math.round((semitons * 7) / 12);
  while (passos - aproxPassos > 3) passos -= 7;
  while (aproxPassos - passos > 3) passos += 7;
  return { passos, semitons };
}

/** Converte MIDI em altura, preferindo sustenidos (quintas >= 0) ou bemóis. */
export function alturaDoMidi(midi, quintas = 0) {
  const pc = ((midi % 12) + 12) % 12;
  const oitavaBase = Math.floor(midi / 12) - 1;
  const alts = alteracoesDaArmadura(quintas);
  // 1) nota da própria armadura
  for (let p = 0; p < 7; p++) {
    if ((((SEMITONS[p] + alts[p]) % 12) + 12) % 12 === pc) {
      const oitava = oitavaBase + (SEMITONS[p] + alts[p] < 0 ? 1 : SEMITONS[p] + alts[p] > 11 ? -1 : 0);
      return { passo: p, alter: alts[p], oitava };
    }
  }
  // 2) natural, sustenido ou bemol conforme a armadura
  const natural = SEMITONS.indexOf(pc);
  if (natural >= 0) return { passo: natural, alter: 0, oitava: oitavaBase };
  if (quintas >= 0) {
    const p = SEMITONS.indexOf(pc - 1);
    return { passo: p, alter: 1, oitava: oitavaBase };
  }
  const p = SEMITONS.indexOf((pc + 1) % 12);
  return { passo: p, alter: -1, oitava: oitavaBase + (pc === 11 ? 1 : 0) };
}
