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
    familia: "madeiras",
    afinacao: "Dó (C)",
    transpositor: false,
    tipoTransposicao: "nenhuma",
    quantidadeOitavas: 2,
    transposicao: { passos: 0, semitons: 0 },
    extensao: { min: 60, max: 86 }, // DÓ a RÉ5 (C4–D6 escritos)
    claves: ["treble"],
    somOitava: 12,
    programaMidi: 74,
    acompanhamento: false,
    tessituraConfortavel: null,
    perfilAdaptacao: {
      extensao: { min: 72, max: 98 }, // DÓ5 a RÉ7
      somOitava: 0,
      quantidadeOitavas: 2,
      tessituraConfortavel: null,
    },
  },
  clarineta: {
    id: "clarineta",
    nome: "Clarineta em Si bemol",
    nomeCurto: "Clarineta (Sib)",
    familia: "madeiras",
    afinacao: "Si bemol (Bb)",
    transpositor: true,
    tipoTransposicao: "intervalo",
    quantidadeOitavas: 4,
    transposicao: { passos: 1, semitons: 2 }, // escreve-se uma 2ª maior acima do som real
    extensao: { min: 52, max: 91 }, // MI2 a SOL5 (E3–G6 escritos)
    claves: ["treble"],
    somOitava: 0,
    programaMidi: 71,
    acompanhamento: false,
    tessituraConfortavel: null,
    perfilAdaptacao: {
      extensao: { min: 52, max: 96 }, // MI3 a DÓ7 escritos
      quantidadeOitavas: 4,
      tessituraConfortavel: null,
    },
  },
  teclado: {
    id: "teclado",
    nome: "Teclado (pauta dupla)",
    nomeCurto: "Teclado",
    familia: "teclas",
    afinacao: "Dó (C)",
    transpositor: false,
    tipoTransposicao: "nenhuma",
    quantidadeOitavas: 5,
    transposicao: { passos: 0, semitons: 0 },
    extensao: { min: 36, max: 96 }, // DÓ1 a DÓ6 (C2–C7)
    claves: ["treble", "bass"],
    somOitava: 0,
    programaMidi: 0,
    acompanhamento: true,
    tessituraConfortavel: null,
    perfilAdaptacao: {
      separarMaos: true,
      quantidadeOitavas: 5,
      tessituraConfortavel: null,
    },
  },
  "saxofone-soprano": {
    id: "saxofone-soprano",
    nome: "Saxofone soprano em Si bemol",
    nomeCurto: "Sax soprano (Sib)",
    familia: "madeiras",
    afinacao: "Si bemol (Bb)",
    transpositor: true,
    tipoTransposicao: "intervalo",
    quantidadeOitavas: 3,
    transposicao: { passos: 1, semitons: 2 },
    extensao: { min: 58, max: 90 }, // SIb3 a FÁ#6 escritos; G6 pode ser configurado
    extensaoConfiguravel: { max: 91 },
    claves: ["treble"],
    somOitava: 0,
    programaMidi: 64,
    acompanhamento: false,
    tessituraConfortavel: null,
  },
  "saxofone-alto": {
    id: "saxofone-alto",
    nome: "Saxofone alto em Mi bemol",
    nomeCurto: "Sax alto (Mib)",
    familia: "madeiras",
    afinacao: "Mi bemol (Eb)",
    transpositor: true,
    tipoTransposicao: "intervalo",
    quantidadeOitavas: 3,
    transposicao: { passos: 5, semitons: 9 },
    extensao: { min: 58, max: 90 }, // SIb3 a FÁ#6 escritos
    claves: ["treble"],
    somOitava: 0,
    programaMidi: 65,
    acompanhamento: false,
    tessituraConfortavel: null,
  },
  "saxofone-tenor": {
    id: "saxofone-tenor",
    nome: "Saxofone tenor em Si bemol",
    nomeCurto: "Sax tenor (Sib)",
    familia: "madeiras",
    afinacao: "Si bemol (Bb)",
    transpositor: true,
    tipoTransposicao: "intervalo",
    quantidadeOitavas: 3,
    transposicao: { passos: 8, semitons: 14 },
    extensao: { min: 58, max: 90 }, // SIb3 a FÁ#6 escritos
    claves: ["treble"],
    somOitava: 0,
    programaMidi: 66,
    acompanhamento: false,
    tessituraConfortavel: null,
  },
  "saxofone-baritono": {
    id: "saxofone-baritono",
    nome: "Saxofone barítono em Mi bemol",
    nomeCurto: "Sax barítono (Mib)",
    familia: "madeiras",
    afinacao: "Mi bemol (Eb)",
    transpositor: true,
    tipoTransposicao: "intervalo",
    quantidadeOitavas: 3,
    transposicao: { passos: 12, semitons: 21 },
    extensao: { min: 57, max: 90 }, // LÁ3 a FÁ#6 escritos
    claves: ["treble"],
    somOitava: 0,
    programaMidi: 67,
    acompanhamento: false,
    tessituraConfortavel: null,
  },
};

export const LISTA_INSTRUMENTOS = Object.values(INSTRUMENTOS);

export function instrumento(id, perfil = "padrao", configuracao = {}) {
  const atual = INSTRUMENTOS[id] || INSTRUMENTOS.flauta;
  if (perfil !== "adaptacao") return atual;
  const adaptacao = { ...atual, ...(atual.perfilAdaptacao || {}), perfilAdaptacao: undefined };
  if (atual.extensaoConfiguravel && configuracao.extensaoMaxima === atual.extensaoConfiguravel.max) {
    adaptacao.extensao = { ...adaptacao.extensao, max: configuracao.extensaoMaxima };
  }
  return adaptacao;
}
