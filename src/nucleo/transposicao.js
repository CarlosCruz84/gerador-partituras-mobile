// Transposição de tom, troca de oitava para caber no instrumento, avisos de extensão
// e simplificação (modo iniciante).
import { lerCifra } from "./cifras.js";
import { ticksDe, ticksDoTempo } from "./duracoes.js";
import { dividirEmCompassos } from "./compassos.js";
import { eventosComTicks, prepararEventos } from "./modelo.js";
import { instrumento } from "./instrumentos.js";
import {
  LETRAS,
  armaduraTransposta,
  intervaloEntreTonalidades,
  midiDe,
  nomePt,
  transporAltura,
} from "./notas.js";

/** Transpõe o símbolo de uma cifra ("F#m/A" + 2ª maior → "G#m/B"). */
export function transporCifra(simbolo, intervalo) {
  const c = lerCifra(simbolo);
  if (!c) return simbolo;
  const nome = (a) => {
    const t = transporAltura({ ...a, oitava: 4 }, intervalo);
    return LETRAS[t.passo] + (t.alter > 0 ? "#".repeat(t.alter) : "b".repeat(-t.alter));
  };
  const qual = c.qualidade;
  return nome(c.fundamental) + qual + (c.baixo ? `/${nome(c.baixo)}` : "");
}

function transporEventos(eventos, intervalo) {
  return eventos.map((e) => {
    let r = e;
    if (e.t === "nota") r = { ...e, altura: transporAltura(e.altura, intervalo) };
    if (e.cifra) r = { ...r, cifra: transporCifra(e.cifra, intervalo) };
    return r;
  });
}

/** Deslocamento de oitavas (−3..3) que deixa mais notas dentro da extensão. */
export function melhorOitava(midis, { min, max }) {
  let melhor = { k: 0, fora: Infinity };
  // A ordem dá preferência ao menor deslocamento quando o resultado empata.
  for (const k of [0, 1, -1, 2, -2, 3, -3]) {
    const fora = midis.filter((m) => m + 12 * k < min || m + 12 * k > max).length;
    if (fora < melhor.fora) melhor = { k, fora };
  }
  return melhor.k;
}

/**
 * Prepara a partitura para o instrumento: resolve cifras, simplifica (se pedido),
 * transpõe (tom do usuário + transposição do instrumento + oitava) e lista avisos.
 * Devolve { eventos (escritos), armadura (escrita), intervalo, oitavas, avisos }.
 */
export function escreverParaInstrumento(partitura) {
  const adaptacao = partitura.adaptacao?.versao === 1;
  const instr = instrumento(partitura.instrumento, adaptacao ? "adaptacao" : "padrao", partitura.adaptacao);
  const { opcoes } = partitura;
  let eventos = prepararEventos(partitura.eventos, partitura.compasso);
  if (opcoes.simplificar) eventos = simplificarRitmo(eventos);

  const modoNotacao = adaptacao ? partitura.adaptacao.modoNotacao : "escrita";
  const semitonsInstrumento = modoNotacao === "concerto" ? 0 : instr.transposicao.semitons;
  const passosInstrumento = modoNotacao === "concerto" ? 0 : instr.transposicao.passos;
  const semitons = (opcoes.transporSemitons || 0) + semitonsInstrumento;
  const armadura = armaduraTransposta(partitura.armadura, semitons);
  const intervalo = semitons === 0 && passosInstrumento === 0
    ? { passos: 0, semitons: 0 }
    : intervaloEntreTonalidades(partitura.armadura, armadura, semitons);

  let escritos = transporEventos(eventos, intervalo);
  let oitavas = 0;
  if (!adaptacao && opcoes.ajustarExtensao) {
    const midis = escritos.filter((e) => e.t === "nota").map((e) => midiDe(e.altura));
    oitavas = melhorOitava(midis, instr.extensao);
    if (oitavas) {
      const desloc = { passos: 7 * oitavas, semitons: 12 * oitavas };
      escritos = escritos.map((e) => (e.t === "nota" ? { ...e, altura: transporAltura(e.altura, desloc) } : e));
    }
  }

  const extensao = adaptacao && modoNotacao === "concerto" && instr.transposicao.semitons
    ? {
        min: instr.extensao.min - instr.transposicao.semitons,
        max: instr.extensao.max - instr.transposicao.semitons,
      }
    : instr.extensao;
  const avisos = [];
  const localizacoes = new Map();
  for (const compasso of dividirEmCompassos(escritos, partitura.compasso)) {
    for (const item of compasso.itens) {
      if (!localizacoes.has(item.evento)) {
        localizacoes.set(item.evento, {
          compasso: compasso.numero,
          tempo: Math.round((item.inicio / ticksDoTempo(partitura.compasso) + 1) * 100) / 100,
        });
      }
    }
  }
  let numeroNota = 0;
  escritos.forEach((e, indice) => {
    if (e.t !== "nota") return;
    numeroNota += 1;
    const m = midiDe(e.altura);
    if (m < extensao.min || m > extensao.max) {
      const deslocamentoSugerido = sugestaoOitava(m, extensao);
      avisos.push({
        indice,
        origem: e.origem ?? indice,
        numeroNota,
        ...localizacoes.get(indice),
        tipo: "extensao",
        deslocamentoSugerido,
        mensagem: `Nota ${numeroNota} (${nomePt(e.altura)}) está ${m < extensao.min ? "abaixo" : "acima"} da extensão da ${instr.nomeCurto.toLowerCase()}.`,
      });
    }
  });
  return {
    eventos: escritos,
    armadura,
    intervalo: {
      passos: intervalo.passos + 7 * oitavas,
      semitons: intervalo.semitons + 12 * oitavas,
    },
    oitavas,
    avisos,
    extensao,
    modoNotacao,
  };
}

/** Sugestão individual de oitava; não altera a nota automaticamente. */
function sugestaoOitava(midi, extensao) {
  for (const oitavas of [1, -1, 2, -2, 3, -3]) {
    const candidato = midi + 12 * oitavas;
    if (candidato >= extensao.min && candidato <= extensao.max) return oitavas;
  }
  return null;
}

const GRADE = 24; // colcheia

/**
 * Modo iniciante: alinha as notas à grade de colcheias. Semicolcheias e figuras
 * pontuadas curtas viram colcheias (fica a primeira nota de cada colcheia).
 */
export function simplificarRitmo(eventos) {
  const saida = [];
  let trecho = []; // notas/pausas consecutivas
  let pos = 0;

  const descarregar = () => {
    if (!trecho.length) return;
    const mantidos = [];
    for (const it of trecho) {
      const inicio = Math.floor(it.inicio / GRADE) * GRADE;
      const ultimo = mantidos[mantidos.length - 1];
      if (ultimo && ultimo.inicio === inicio) continue;
      mantidos.push({ ...it, inicio });
    }
    const fimTrecho = Math.ceil(trecho[trecho.length - 1].fim / GRADE) * GRADE;
    mantidos.forEach((it, k) => {
      const fim = k + 1 < mantidos.length ? mantidos[k + 1].inicio : fimTrecho;
      saida.push(...eventosComTicks(it.evento, fim - it.inicio));
    });
    trecho = [];
  };

  for (const e of eventos) {
    if (e.t === "nota" || e.t === "pausa") {
      const t = ticksDe(e.dur);
      trecho.push({ evento: e, inicio: pos, fim: pos + t });
      pos += t;
    } else {
      descarregar();
      saida.push(e);
    }
  }
  descarregar();
  return saida;
}
