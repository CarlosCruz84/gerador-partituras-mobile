// Durações em "ticks": semibreve = 192, semínima = 48 (divisível por 3 para quiálteras futuras).
// Uma figura é { valor, pontos }: valor 1 (semibreve), 2 (mínima), 4 (semínima),
// 8 (colcheia), 16 (semicolcheia), 32 (fusa); pontos 0..2.

export const TICKS_SEMIBREVE = 192;
export const TICKS_SEMINIMA = 48;
export const VALORES = [1, 2, 4, 8, 16, 32];

export const NOMES_FIGURAS = {
  1: "semibreve",
  2: "mínima",
  4: "semínima",
  8: "colcheia",
  16: "semicolcheia",
  32: "fusa",
};

export function ticksDe({ valor, pontos = 0 }) {
  const base = TICKS_SEMIBREVE / valor;
  let total = base;
  let acrescimo = base;
  for (let i = 0; i < pontos; i++) {
    acrescimo /= 2;
    total += acrescimo;
  }
  return total;
}

/** Capacidade de um compasso { num, den } em ticks. */
export function ticksDoCompasso({ num, den }) {
  return (num * TICKS_SEMIBREVE) / den;
}

/** Duração de um tempo (unidade de tempo) em ticks. */
export function ticksDoTempo({ den }) {
  return TICKS_SEMIBREVE / den;
}

/** Figura exata para um número de ticks, ou null. */
export function figuraExata(ticks) {
  for (const valor of VALORES) {
    for (let pontos = 0; pontos <= 2; pontos++) {
      if (ticksDe({ valor, pontos }) === ticks) return { valor, pontos };
    }
  }
  return null;
}

/**
 * Decompõe ticks em figuras (maior primeiro, com no máximo 1 ponto),
 * para dividir notas na barra de compasso. Ex.: 144 → [mínima pontuada].
 */
export function ticksParaFiguras(ticks) {
  const figuras = [];
  let resto = ticks;
  while (resto >= ticksDe({ valor: 32 })) {
    let escolhida = null;
    for (const valor of VALORES) {
      for (const pontos of [1, 0]) {
        const t = ticksDe({ valor, pontos });
        if (t <= resto && (!escolhida || t > ticksDe(escolhida))) escolhida = { valor, pontos };
      }
    }
    figuras.push(escolhida);
    resto -= ticksDe(escolhida);
  }
  return figuras;
}

/** Duração no formato do VexFlow: "8", "4r". */
export function duracaoVexflow({ valor }, pausa = false) {
  return `${valor === 1 ? "w" : valor === 2 ? "h" : valor === 4 ? "q" : valor}${pausa ? "r" : ""}`;
}

/** Nome do tipo de figura no MusicXML. */
export const TIPO_MUSICXML = {
  1: "whole",
  2: "half",
  4: "quarter",
  8: "eighth",
  16: "16th",
  32: "32nd",
};
