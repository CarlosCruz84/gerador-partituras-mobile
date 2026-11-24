// Módulos de instrumento. Para incluir um novo, basta acrescentar um objeto aqui.
//
//   transposicao: intervalo de SOM REAL → ESCRITA ({ passos, semitons }); 0 = instrumento em Dó
//   extensao:     notas ESCRITAS permitidas (MIDI)
//   claves:       uma pauta ("treble") ou pauta dupla (["treble", "bass"])
//   somOitava:    deslocamento do som tocado em relação ao escrito (flauta soprano soa 8ª acima)
//   programaMidi: timbre General MIDI (0-127) usado no playback e no arquivo MIDI
//   acompanhamento: se as cifras viram acordes na clave de Fá (teclado)

export const INSTRUMENTOS = {
  flauta: {
    id: "flauta",
    nome: "Flauta doce soprano (germânica)",
    nomeCurto: "Flauta doce",
    transposicao: { passos: 0, semitons: 0 },
    extensao: { min: 60, max: 86 }, // DÓ a RÉ5 (C4–D6 escritos)
    claves: ["treble"],
    somOitava: 12,
    programaMidi: 74,
    acompanhamento: false,
  },
  clarineta: {
    id: "clarineta",
    nome: "Clarineta em Si bemol",
    nomeCurto: "Clarineta (Sib)",
    transposicao: { passos: 1, semitons: 2 }, // escreve-se uma 2ª maior acima do som real
    extensao: { min: 52, max: 91 }, // MI2 a SOL5 (E3–G6 escritos)
    claves: ["treble"],
    somOitava: 0,
    programaMidi: 71,
    acompanhamento: false,
  },
  teclado: {
    id: "teclado",
    nome: "Teclado (pauta dupla)",
    nomeCurto: "Teclado",
    transposicao: { passos: 0, semitons: 0 },
    extensao: { min: 36, max: 96 }, // DÓ1 a DÓ6 (C2–C7)
    claves: ["treble", "bass"],
    somOitava: 0,
    programaMidi: 0,
    acompanhamento: true,
  },
};

export const LISTA_INSTRUMENTOS = Object.values(INSTRUMENTOS);

export function instrumento(id) {
  return INSTRUMENTOS[id] || INSTRUMENTOS.flauta;
}
