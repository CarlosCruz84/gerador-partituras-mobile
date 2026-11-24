// Cifras (C, Dm, G7, Am, F#m, Bb7M, C/E...): reconhecimento e notas do acorde.
import { LETRAS, transporAltura } from "./notas.js";

// Intervalos: [passos diatônicos, semitons] a partir da fundamental.
const I = {
  T: [0, 0],
  m3: [2, 3],
  M3: [2, 4],
  b5: [4, 6],
  P5: [4, 7],
  a5: [4, 8],
  M6: [5, 9],
  d7: [6, 9],
  m7: [6, 10],
  M7: [6, 11],
  M2: [1, 2],
  P4: [3, 5],
  M9: [8, 14],
};

// Qualidades aceitas (comparadas sem diferenciar maiúsculas, exceto "M" de 7M).
const QUALIDADES = [
  ["m7b5", ["T", "m3", "b5", "m7"]],
  ["ø", ["T", "m3", "b5", "m7"]],
  ["maj7", ["T", "M3", "P5", "M7"]],
  ["7M", ["T", "M3", "P5", "M7"]],
  ["m7", ["T", "m3", "P5", "m7"]],
  ["m6", ["T", "m3", "P5", "M6"]],
  ["m9", ["T", "m3", "P5", "m7", "M9"]],
  ["dim7", ["T", "m3", "b5", "d7"]],
  ["dim", ["T", "m3", "b5"]],
  ["°", ["T", "m3", "b5"]],
  ["aug", ["T", "M3", "a5"]],
  ["+", ["T", "M3", "a5"]],
  ["sus2", ["T", "M2", "P5"]],
  ["sus4", ["T", "P4", "P5"]],
  ["sus", ["T", "P4", "P5"]],
  ["add9", ["T", "M3", "P5", "M9"]],
  ["m", ["T", "m3", "P5"]],
  ["7", ["T", "M3", "P5", "m7"]],
  ["6", ["T", "M3", "P5", "M6"]],
  ["9", ["T", "M3", "P5", "m7", "M9"]],
  ["", ["T", "M3", "P5"]],
];

/** Expressão de uma cifra isolada (usada pelo leitor de texto). */
export const RE_CIFRA = /^([A-Ga-g])(#|♯|b|♭)?(m7b5|maj7|7M|m7|m6|m9|dim7|dim|aug|sus2|sus4|sus|add9|m|M|ø|°|\+|7|6|9)?(\/([A-Ga-g])(#|♯|b|♭)?)?$/;

function acidente(s) {
  if (!s) return 0;
  return s === "#" || s === "♯" ? 1 : -1;
}

/**
 * Lê uma cifra. Devolve null se o texto não for cifra.
 * { simbolo, fundamental: {passo, alter}, qualidade, intervalos, baixo }
 */
export function lerCifra(texto) {
  const m = RE_CIFRA.exec(texto.trim());
  if (!m) return null;
  const [, letra, acid, qual = "", , letraBaixo, acidBaixo] = m;
  const q = qual === "M" ? "" : qual; // "CM" = dó maior
  const entrada = QUALIDADES.find(([nome]) => nome === q) || QUALIDADES.find(([nome]) => nome.toLowerCase() === q.toLowerCase());
  if (!entrada) return null;
  const fundamental = { passo: LETRAS.indexOf(letra.toUpperCase()), alter: acidente(acid) };
  const baixo = letraBaixo ? { passo: LETRAS.indexOf(letraBaixo.toUpperCase()), alter: acidente(acidBaixo) } : null;
  return {
    simbolo: normalizarSimbolo(letra, acid, q, letraBaixo, acidBaixo),
    fundamental,
    qualidade: entrada[0],
    intervalos: entrada[1].map((n) => I[n]),
    baixo,
  };
}

function normalizarSimbolo(letra, acid, qual, letraBaixo, acidBaixo) {
  const a = (x) => (x ? (acidente(x) > 0 ? "#" : "b") : "");
  return letra.toUpperCase() + a(acid) + qual + (letraBaixo ? `/${letraBaixo.toUpperCase()}${a(acidBaixo)}` : "");
}

/** Notas do acorde a partir da fundamental na oitava indicada. */
export function notasDoAcorde(cifra, oitava = 4) {
  const raiz = { ...cifra.fundamental, oitava };
  return cifra.intervalos.map(([passos, semitons]) => transporAltura(raiz, { passos, semitons }));
}

/** Nota do baixo (fundamental ou baixo invertido) na oitava indicada. */
export function baixoDoAcorde(cifra, oitava = 3) {
  const b = cifra.baixo || cifra.fundamental;
  return { ...b, oitava };
}
