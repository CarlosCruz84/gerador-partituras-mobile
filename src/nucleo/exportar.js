// Exportação MusicXML e MIDI a partir das notas planejadas para cada instrumento.
import { dividirEmCompassos } from "./compassos.js";
import { TIPO_MUSICXML, ticksDe, ticksDoCompasso } from "./duracoes.js";
import { instrumento } from "./instrumentos.js";
import { LETRAS, midiDe } from "./notas.js";
import { planejar } from "./plano.js";
import { escreverParaInstrumento } from "./transposicao.js";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const DIVISOES = 48; // por semínima
const TICKS_VEXFLOW = { w: 192, h: 96, q: 48, 8: 24, 16: 12, 32: 6 };
const TIPO_VEXFLOW_MUSICXML = { w: "whole", h: "half", q: "quarter", 8: "eighth", 16: "16th", 32: "32nd" };

function harmonia(simbolo) {
  const m = /^([A-G])(#|b)?(.*?)(?:\/([A-G])(#|b)?)?$/.exec(simbolo);
  if (!m) return "";
  const [, raiz, ac, qual, baixo, acBaixo] = m;
  const alt = (a) => (a ? `<root-alter>${a === "#" ? 1 : -1}</root-alter>` : "");
  const tipos = { "": "major", m: "minor", 7: "dominant", m7: "minor-seventh", maj7: "major-seventh", "7M": "major-seventh", dim: "diminished", "°": "diminished", aug: "augmented", "+": "augmented", sus4: "suspended-fourth", sus: "suspended-fourth", sus2: "suspended-second", 6: "major-sixth", m6: "minor-sixth", 9: "dominant-ninth", m7b5: "half-diminished", "ø": "half-diminished", dim7: "diminished-seventh" };
  const kind = tipos[qual] || "major";
  const b = baixo ? `<bass><bass-step>${baixo}</bass-step>${acBaixo ? `<bass-alter>${acBaixo === "#" ? 1 : -1}</bass-alter>` : ""}</bass>` : "";
  return `<harmony><root><root-step>${raiz}</root-step>${alt(ac)}</root><kind text="${esc(qual)}">${kind}</kind>${b}</harmony>`;
}

export function paraMusicXML(partitura) {
  const adaptacao = partitura.adaptacao?.versao === 1;
  const instr = instrumento(
    partitura.instrumento,
    adaptacao ? "adaptacao" : "padrao",
    partitura.adaptacao,
  );
  const tecladoAdaptado = adaptacao && instr.separarMaos;
  const escrita = escreverParaInstrumento(partitura);
  const compassos = dividirEmCompassos(escrita.eventos, partitura.compasso);
  const plano = tecladoAdaptado ? planejar(partitura) : null;
  const { num, den } = partitura.compasso;
  const cap = ticksDoCompasso(partitura.compasso);
  const xml = [];
  compassos.forEach((c, k) => {
    xml.push(`<measure number="${c.numero}"${!c.completo && k === 0 ? ' implicit="yes"' : ""}>`);
    if (k === 0) {
      const claves = tecladoAdaptado
        ? '<clef number="1"><sign>G</sign><line>2</line></clef><clef number="2"><sign>F</sign><line>4</line></clef>'
        : '<clef><sign>G</sign><line>2</line></clef>';
      const pautas = tecladoAdaptado ? "<staves>2</staves>" : "";
      const transposicaoAtiva = instr.transposicao.semitons &&
        (!adaptacao || partitura.adaptacao.modoNotacao !== "concerto");
      xml.push(
        `<attributes><divisions>${DIVISOES}</divisions><key><fifths>${escrita.armadura}</fifths></key>` +
          `<time><beats>${num}</beats><beat-type>${den}</beat-type></time>${pautas}${claves}` +
          (transposicaoAtiva ? `<transpose><diatonic>${-instr.transposicao.passos}</diatonic><chromatic>${-instr.transposicao.semitons}</chromatic></transpose>` : "") +
          `</attributes>`,
      );
    }
    if (c.barraInicio === "repInicio" || (c.volta && c.volta.inicio)) {
      xml.push(
        `<barline location="left">${c.barraInicio === "repInicio" ? '<bar-style>heavy-light</bar-style><repeat direction="forward"/>' : ""}` +
          `${c.volta && c.volta.inicio ? `<ending number="${c.volta.n}" type="start">${c.volta.n}.</ending>` : ""}</barline>`,
      );
    }
    for (const it of c.itens) {
      if (it.cifra) xml.push(harmonia(it.cifra));
      const dur = ticksDe(it.dur) * (DIVISOES / 48);
      const inteira = it.t === "pausa" && c.itens.length === 1 && c.ocupado === cap;
      let s = "<note>";
      if (it.t === "pausa") s += inteira ? '<rest measure="yes"/>' : "<rest/>";
      else {
        const a = it.altura;
        s += `<pitch><step>${LETRAS[a.passo]}</step>${a.alter ? `<alter>${a.alter}</alter>` : ""}<octave>${a.oitava}</octave></pitch>`;
      }
      s += `<duration>${dur}</duration>`;
      if (it.ligaAnt) s += '<tie type="stop"/>';
      if (it.ligaProx) s += '<tie type="start"/>';
      let numeroPauta = null;
      if (tecladoAdaptado) {
        const mao = partitura.opcoes.maosManuais?.[it.origem] ||
          (it.t === "nota" && escrita.eventos[it.evento]?.altura
            ? midiDe(escrita.eventos[it.evento].altura) >= 60 ? "direita" : "esquerda"
            : "direita");
        s += "<voice>1</voice>";
        numeroPauta = mao === "esquerda" ? 2 : 1;
      }
      if (!inteira) s += `<type>${TIPO_MUSICXML[it.dur.valor]}</type>` + "<dot/>".repeat(it.dur.pontos || 0);
      if (numeroPauta) s += `<staff>${numeroPauta}</staff>`;
      if (it.ligaAnt || it.ligaProx) {
        s += `<notations>${it.ligaAnt ? '<tied type="stop"/>' : ""}${it.ligaProx ? '<tied type="start"/>' : ""}</notations>`;
      }
      xml.push(`${s}</note>`);
    }
    if (tecladoAdaptado) {
      xml.push(`<backup><duration>${c.ocupado}</duration></backup>`);
      const acompanhamento = plano.compassos[k].pautas[1][1];
      for (const item of acompanhamento) {
        const dur = item.compassoInteiro
          ? c.ocupado
          : Math.round(TICKS_VEXFLOW[item.dur] * (item.pontos ? 1.5 : 1));
        const tipo = item.compassoInteiro ? "" : `<type>${TIPO_VEXFLOW_MUSICXML[item.dur]}</type>${"<dot/>".repeat(item.pontos || 0)}`;
        if (item.pausa) {
          xml.push(`<note><rest${item.compassoInteiro ? ' measure="yes"' : ""}/><duration>${dur}</duration><voice>2</voice>${tipo}<staff>2</staff></note>`);
        } else {
          item.alturas.forEach((altura, indice) => {
            const pitch = `<pitch><step>${LETRAS[altura.passo]}</step>${altura.alter ? `<alter>${altura.alter}</alter>` : ""}<octave>${altura.oitava}</octave></pitch>`;
            xml.push(`<note>${indice ? "<chord/>" : ""}${pitch}<duration>${dur}</duration><voice>2</voice>${tipo}<staff>2</staff></note>`);
          });
        }
      }
    }
    const fim = c.barraFim;
    if (fim !== "simples" || (c.volta && c.volta.fim)) {
      const estilo = { repFim: "light-heavy", final: "light-heavy", dupla: "light-light" }[fim];
      xml.push(
        `<barline location="right">${estilo ? `<bar-style>${estilo}</bar-style>` : ""}` +
          `${c.volta && c.volta.fim ? `<ending number="${c.volta.n}" type="${c.volta.n === 1 ? "stop" : "discontinue"}"/>` : ""}` +
          `${fim === "repFim" ? '<repeat direction="backward"/>' : ""}</barline>`,
      );
    }

    xml.push("</measure>");
  });
  const titulo = partitura.autor ? `${partitura.titulo} (${partitura.autor})` : partitura.titulo;
  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
<work><work-title>${esc(titulo)}</work-title></work>
<identification><encoding><software>Gerador de Partituras</software></encoding></identification>
<part-list><score-part id="P1"><part-name>${esc(instr.nome)}</part-name>
<midi-instrument id="P1-I1"><midi-program>${instr.programaMidi + 1}</midi-program></midi-instrument></score-part></part-list>
<part id="P1">
${xml.join("\n")}
</part>
</score-partwise>
`;
}

// ---------- MIDI (Standard MIDI File, formato 0) ----------

function varLen(n) {
  const bytes = [n & 0x7f];
  while ((n >>= 7)) bytes.unshift((n & 0x7f) | 0x80);
  return bytes;
}

/**
 * Gera um arquivo MIDI a partir do playback do plano (som real, ritornelos desdobrados).
 * @returns Uint8Array
 */
export function paraMIDI(playback) {
  const ppq = 480;
  const bpm = playback.andamento || 90;
  const tickDe = (seg) => Math.round((seg * bpm * ppq) / 60);
  const eventos = [];
  for (const n of playback.notas) {
    const canal = n.voz === 1 ? 1 : 0;
    eventos.push({ t: tickDe(n.inicio), dados: [0x90 | canal, n.midi, n.voz === 1 ? 70 : 90] });
    eventos.push({ t: tickDe(n.inicio + n.dur) - 1, dados: [0x80 | canal, n.midi, 0] });
  }
  eventos.sort((a, b) => a.t - b.t || (a.dados[0] & 0xf0) - (b.dados[0] & 0xf0));
  const us = Math.round(60000000 / bpm);
  const trilha = [
    ...[0, 0xff, 0x51, 0x03, (us >> 16) & 0xff, (us >> 8) & 0xff, us & 0xff],
    ...[0, 0xc0, playback.programa],
    ...[0, 0xc1, playback.programa],
  ];
  let ultimo = 0;
  for (const e of eventos) {
    trilha.push(...varLen(Math.max(0, e.t - ultimo)), ...e.dados);
    ultimo = Math.max(ultimo, e.t);
  }
  trilha.push(0, 0xff, 0x2f, 0);
  const tam = trilha.length;
  return new Uint8Array([
    ...[0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, (ppq >> 8) & 0xff, ppq & 0xff],
    ...[0x4d, 0x54, 0x72, 0x6b, (tam >> 24) & 0xff, (tam >> 16) & 0xff, (tam >> 8) & 0xff, tam & 0xff],
    ...trilha,
  ]);
}

/** Base64 sem depender de Buffer/btoa (funciona no Hermes e no Node). */
export function paraBase64(bytes) {
  const tabela = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let s = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b = 0, c = 0] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    const n = (a << 16) | (b << 8) | c;
    s += tabela[(n >> 18) & 63] + tabela[(n >> 12) & 63];
    s += i + 1 < bytes.length ? tabela[(n >> 6) & 63] : "=";
    s += i + 2 < bytes.length ? tabela[n & 63] : "=";
  }
  return s;
}
