// Testes da lógica pura (node --test). Rodar: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { lerCifra, notasDoAcorde } from "../src/nucleo/cifras.js";
import { dividirEmCompassos, ordemDeExecucao } from "../src/nucleo/compassos.js";
import { EXEMPLOS } from "../src/nucleo/exemplos.js";
import { paraBase64, paraMIDI, paraMusicXML } from "../src/nucleo/exportar.js";
import { novaPartitura, prepararEventos } from "../src/nucleo/modelo.js";
import { midiDe, nomePt } from "../src/nucleo/notas.js";
import { lerTexto } from "../src/nucleo/parser.js";
import { planejar } from "../src/nucleo/plano.js";
import { serializar } from "../src/nucleo/serializar.js";
import { gerarTextoNotas } from "../src/nucleo/textoNotas.js";
import { escreverParaInstrumento, simplificarRitmo, transporCifra } from "../src/nucleo/transposicao.js";

const partituraDe = (ex, extra = {}) => {
  const lido = lerTexto(ex.texto);
  assert.deepEqual(lido.erros, [], `erros em ${ex.titulo}`);
  return novaPartitura({ ...ex, eventos: lido.eventos, ...extra });
};

const textoDe = (p) => {
  const esc = escreverParaInstrumento(p);
  return gerarTextoNotas(dividirEmCompassos(esc.eventos, p.compasso), p.opcoes).map((l) => l.texto);
};

test("nomes das notas no padrão do caderno", () => {
  assert.equal(nomePt({ passo: 0, alter: 0, oitava: 5 }), "DÓ4");
  assert.equal(nomePt({ passo: 6, alter: -1, oitava: 4 }), "SIb");
  assert.equal(nomePt({ passo: 4, alter: 1, oitava: 4 }), "SOL#");
  assert.equal(nomePt({ passo: 4, alter: 0, oitava: 3 }), "SOL2");
});

test("lê notas com acentos, minúsculas, oitava, duração e notas grudadas", () => {
  const { formato, eventos, erros } = lerTexto("si Si dó4 RÉ4RÉ4 Re sol#/8 SIb/2. MI.. P/8 ||: [1] :||");
  assert.equal(formato, "notas");
  assert.deepEqual(erros, []);
  const notas = eventos.filter((e) => e.t === "nota");
  assert.deepEqual(notas.map((n) => midiDe(n.altura)), [71, 71, 72, 74, 74, 62, 68, 70, 64]);
  assert.deepEqual(notas[6].dur, { valor: 8, pontos: 0 });
  assert.deepEqual(notas[7].dur, { valor: 2, pontos: 1 });
  assert.deepEqual(notas[8].dur, { valor: 2, pontos: 0 }); // MI.. = longa
  assert.ok(eventos.some((e) => e.t === "volta"));
});

test("destaca entradas inválidas com a posição", () => {
  const { erros } = lerTexto("DÓ RÉ XYZ MI/3");
  assert.equal(erros.length, 2);
  assert.equal(erros[0].texto, "XYZ");
  assert.equal(erros[0].inicio, 6);
  assert.match(erros[1].erro, /Duração/);
});

test("reconhece cifras e o formato automaticamente", () => {
  assert.equal(lerTexto("C Dm G7 Am F#m").formato, "cifras");
  assert.equal(lerTexto("[C] DÓ MI SOL").formato, "misto");
  const c = lerCifra("F#m");
  assert.deepEqual(notasDoAcorde(c).map(nomePt), ["FÁ#", "LÁ", "DÓ#4"]);
  assert.equal(transporCifra("Bb7", { passos: 1, semitons: 2 }), "C7");
});

test("cifras sozinhas viram arpejo de 1 compasso cada", () => {
  const { eventos } = lerTexto("C G7");
  const prep = prepararEventos(eventos, { num: 4, den: 4 });
  assert.equal(prep.length, 8);
  assert.equal(prep[0].cifra, "C");
  assert.equal(prep[4].cifra, "G7");
});

test("divide em compassos e liga a nota que passa da barra", () => {
  const { eventos } = lerTexto("DÓ DÓ DÓ RÉ/2 MI");
  const cs = dividirEmCompassos(eventos, { num: 4, den: 4 });
  assert.equal(cs.length, 2);
  assert.equal(cs[0].itens[3].ligaProx, true);
  assert.equal(cs[1].itens[0].ligaAnt, true);
  assert.equal(cs[1].barraFim, "final");
});

test("ritornelo com casas 1 e 2 na ordem de execução", () => {
  const { eventos } = lerTexto("DÓ/1 ||: RÉ/1 [1] MI/1 :|| [2] FÁ/1 ] SOL/1");
  const cs = dividirEmCompassos(eventos, { num: 4, den: 4 });
  assert.deepEqual(cs.map((c) => c.volta && c.volta.n), [null, null, 1, 2, null]);
  assert.deepEqual(ordemDeExecucao(cs), [0, 1, 2, 1, 3, 4]);
});

test("Ode à Alegria: texto igual ao do caderno", () => {
  const p = partituraDe(EXEMPLOS[0]);
  assert.deepEqual(textoDe(p), [
    "SI SI DÓ4 RÉ4 RÉ4 DÓ4 SI LÁ SOL SOL LÁ SI SI LÁ LÁ",
    "SI SI DÓ4 RÉ4 RÉ4 DÓ4 SI LÁ SOL SOL LÁ SI LÁ SOL SOL",
    "LÁ LÁ SI SOL LÁ SI DÓ4 SI SOL LÁ SI DÓ4 SI LÁ SOL LÁ RÉ4",
    "SI SI DÓ4 RÉ4 RÉ4 DÓ4 SI LÁ SOL SOL LÁ SI LÁ SOL SOL",
  ]);
});

test("Brilha brilha e Greensleeves: texto igual ao do caderno", () => {
  assert.deepEqual(textoDe(partituraDe(EXEMPLOS[3])), [
    "DÓ DÓ SOL SOL LÁ LÁ SOL",
    "FÁ FÁ MI MI RÉ RÉ DÓ",
    "SOL SOL FÁ FÁ MI MI RÉ",
    "SOL SOL FÁ FÁ MI MI RÉ",
    "DÓ DÓ SOL SOL LÁ LÁ SOL",
    "FÁ FÁ MI MI RÉ RÉ DÓ",
  ]);
  const g = textoDe(partituraDe(EXEMPLOS[5]));
  assert.equal(g[1], "LÁ SI DÓ4 LÁ LÁ SOL# LÁ SI SOL# MI");
  assert.equal(g[3], "LÁ SI DÓ4 SI LÁ SOL# FÁ# SOL# LÁ");
  assert.equal(g[4], "SOL4 SOL4 SOL4 FÁ4 MI4 RÉ4 SI SOL");
});

test("O Ovo: ritornelo no texto; Romeu e Julieta: notas longas com '..'", () => {
  const ovo = textoDe(partituraDe(EXEMPLOS[4]));
  assert.equal(ovo[0], "||: SOL SOL4 FÁ4 MI4 RÉ4 SI SOL SI RÉ4 DÓ4 SI LÁ SOL SI SOL");
  assert.equal(ovo[1], "SI RÉ4 SOL4 FÁ4 MI4 RÉ4 SI SOL SI RÉ4 DÓ4 SI LÁ SOL :||");
  assert.equal(ovo[3], "SOL LÁ SI DÓ4 RÉ4 MI4 SOL4 FÁ4 MI4 RÉ4 DÓ4 SI SOL SI RÉ4 DÓ4 SI LÁ SOL MI SOL LÁ SOL SOL");
  const romeu = textoDe(partituraDe(EXEMPLOS[2]));
  assert.equal(romeu[0], "LÁ DÓ4 SI MI.. MI SOL MI LÁ");
  assert.equal(romeu[1], "LÁ SOL FÁ SOL.. SOL FÁ MI RÉ");
  assert.equal(romeu[7], "DÓ4 RÉ4.. SIb DÓ4.. LÁ SI.. SOL LÁ");
});

test("Asa Branca: seção 'Especial:' no texto", () => {
  const t = textoDe(partituraDe(EXEMPLOS[1]));
  assert.ok(t.includes("Especial:"));
  assert.equal(t[t.length - 1], "FÁ4 RÉ4 MI4 DÓ4 RÉ4 SI DÓ4 LÁ SI SOL LÁ SOL MI SOL SOL");
});

test("clarineta: transpõe 2ª maior acima, com armadura e nomes transpostos", () => {
  const p = partituraDe(EXEMPLOS[3], { instrumento: "clarineta" });
  const esc = escreverParaInstrumento(p);
  assert.equal(esc.armadura, 2); // DÓ maior soa → RÉ maior escrito
  assert.equal(textoDe(p)[0], "RÉ RÉ LÁ LÁ SI SI LÁ");
});

test("ajusta a oitava para caber na flauta e avisa notas fora", () => {
  const { eventos } = lerTexto("DÓ2 RÉ2 MI2 FÁ2 SOL2");
  const p = novaPartitura({ eventos });
  const esc = escreverParaInstrumento(p);
  assert.equal(esc.oitavas, 1);
  assert.equal(esc.avisos.length, 0);
  const longe = novaPartitura({ eventos: lerTexto("DÓ1 DÓ5").eventos });
  assert.ok(escreverParaInstrumento(longe).avisos.length >= 1);
});

test("modo iniciante tira as semicolcheias", () => {
  const { eventos } = lerTexto("DÓ/16 RÉ/16 MI/16 FÁ/16 SOL/4.");
  const s = simplificarRitmo(eventos);
  assert.deepEqual(s.map((e) => [e.dur.valor, e.dur.pontos]), [[8, 0], [8, 0], [4, 1]]);
});

test("serializar e ler de novo dá os mesmos eventos", () => {
  for (const ex of EXEMPLOS) {
    const a = lerTexto(ex.texto).eventos;
    const b = lerTexto(serializar(a)).eventos;
    assert.deepEqual(b.map((e) => e.t), a.map((e) => e.t), ex.titulo);
    assert.deepEqual(b.filter((e) => e.altura).map((e) => midiDe(e.altura)), a.filter((e) => e.altura).map((e) => midiDe(e.altura)));
  }
});

test("plano, MusicXML e MIDI de todos os exemplos (e do teclado com cifras)", () => {
  for (const ex of EXEMPLOS) {
    for (const instrumento of ["flauta", "clarineta", "teclado"]) {
      const p = partituraDe(ex, { instrumento });
      const plano = planejar(p);
      assert.ok(plano.compassos.length > 0);
      assert.ok(plano.playback.notas.length > 0);
      const xml = paraMusicXML(p);
      assert.match(xml, /<score-partwise/);
      const midi = paraMIDI(plano.playback);
      assert.equal(String.fromCharCode(...midi.slice(0, 4)), "MThd");
      assert.ok(paraBase64(midi).length > 20);
    }
  }
  const teclado = planejar(partituraDe(EXEMPLOS[6], { instrumento: "teclado" }));
  assert.equal(teclado.claves.length, 2);
  assert.equal(teclado.compassos[0].pautas[1][0].keys.length, 3);
});
