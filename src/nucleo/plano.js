// "Plano de gravação": tudo o que o motor de desenho (VexFlow, dentro do WebView)
// precisa, já calculado aqui em JavaScript puro: compassos, acidentes visíveis,
// clave(s), texto das notas e a lista de notas para o playback.
import { baixoDoAcorde, lerCifra, notasDoAcorde } from "./cifras.js";
import { dividirEmCompassos, ordemDeExecucao } from "./compassos.js";
import { duracaoVexflow, ticksDoCompasso, ticksParaFiguras } from "./duracoes.js";
import { instrumento } from "./instrumentos.js";
import { alteracoesDaArmadura, chaveVexflow, midiDe, tonalidadeLetras } from "./notas.js";
import { gerarTextoNotas, linhasDoTextoManual } from "./textoNotas.js";
import { escreverParaInstrumento } from "./transposicao.js";

const SIMBOLO_ACIDENTE = { "-2": "bb", "-1": "b", 0: "n", 1: "#", 2: "##" };

/** Calcula os acidentes visíveis de um compasso (armadura + acidentes anteriores no compasso). */
function acidentesVisiveis(alturasPorNota, alts) {
  const estado = new Map();
  return alturasPorNota.map(({ alturas, ligaAnt }) =>
    alturas.map((a) => {
      const chave = `${a.passo}/${a.oitava}`;
      const esperado = estado.has(chave) ? estado.get(chave) : alts[a.passo];
      estado.set(chave, a.alter);
      if (ligaAnt || a.alter === esperado) return null;
      return SIMBOLO_ACIDENTE[a.alter];
    }),
  );
}

/** Mão esquerda do teclado: acordes das cifras, na clave de Fá. */
function acompanhamento(compasso, cap, cifraAtiva) {
  const mudancas = [];
  for (const it of compasso.itens) if (it.cifra) mudancas.push({ inicio: it.inicio, cifra: it.cifra });
  const segmentos = [];
  let inicio = 0;
  let cifra = cifraAtiva;
  for (const m of mudancas) {
    if (m.inicio > inicio) segmentos.push({ ticks: m.inicio - inicio, cifra });
    inicio = m.inicio;
    cifra = m.cifra;
  }
  const fim = Math.max(compasso.ocupado, inicio);
  if (fim > inicio) segmentos.push({ ticks: fim - inicio, cifra });
  const itens = [];
  for (const s of segmentos) {
    const c = s.cifra && lerCifra(s.cifra);
    for (const dur of ticksParaFiguras(s.ticks)) {
      if (!c) itens.push({ t: "pausa", dur });
      else {
        const raiz = baixoDoAcorde(c, c.fundamental.passo <= 4 ? 3 : 2);
        const tons = notasDoAcorde({ ...c, fundamental: raiz }, raiz.oitava).slice(0, 3);
        itens.push({ t: "acorde", dur, alturas: tons });
      }
    }
  }
  return { itens, cifraFinal: cifra, cheio: itens.length === 1 && itens[0].t === "pausa" && fim === cap };
}

function notaPlano(item, acidentes, clave, compassoCheio, extensao) {
  const pausa = item.t === "pausa";
  const alturas = item.alturas || (item.altura ? [item.altura] : []);
  const posPausa = clave === "bass" ? "d/3" : "b/4";
  return {
    keys: pausa ? [posPausa] : alturas.map(chaveVexflow),
    midis: alturas.map(midiDe),
    alturas,
    dur: compassoCheio ? "w" : duracaoVexflow(item.dur),
    pontos: compassoCheio ? 0 : item.dur.pontos || 0,
    pausa,
    compassoInteiro: compassoCheio || undefined,
    acidentes: pausa ? [] : acidentes,
    ligaProx: !!item.ligaProx,
    ligaAnt: !!item.ligaAnt,
    cifra: item.cifra || undefined,
    fora: extensao && alturas.some((a) => midiDe(a) < extensao.min || midiDe(a) > extensao.max) ? true : undefined,
    evento: item.evento,
  };
}

function acidentesParaItens(itens, alts) {
  return acidentesVisiveis(
    itens.map((it) => ({ alturas: it.alturas || (it.altura ? [it.altura] : []), ligaAnt: it.ligaAnt })),
    alts,
  );
}

/**
 * Monta o plano de uma partitura.
 * @returns { numero, titulo, autor, compasso, armadura, claves, compassos, texto, avisos, playback }
 */
export function planejar(partitura) {
  const adaptacao = partitura.adaptacao?.versao === 1;
  const instr = instrumento(partitura.instrumento, adaptacao ? "adaptacao" : "padrao", partitura.adaptacao);
  const esc = escreverParaInstrumento(partitura);
  const compassos = dividirEmCompassos(esc.eventos, partitura.compasso);
  const cap = ticksDoCompasso(partitura.compasso);
  const alts = alteracoesDaArmadura(esc.armadura);
  const temCifras = esc.eventos.some((e) => e.cifra);
  const duasPautas = instr.claves.length > 1;
  const dividirTeclado = adaptacao && instr.separarMaos;
  const maosManuais = partitura.opcoes.maosManuais || {};

  let cifraAtiva = null;
  const compassosPlano = compassos.map((c) => {
    const melodiaCheia = c.itens.length === 1 && c.itens[0].t === "pausa" && c.ocupado === cap;
    let pautas;
    let ac = null;
    if (duasPautas) {
      ac = temCifras && !partitura.opcoes.simplificar
        ? acompanhamento(c, cap, cifraAtiva)
        : { itens: [{ t: "pausa", dur: { valor: 1, pontos: 0 } }], cheio: true, cifraFinal: null };
      cifraAtiva = ac.cifraFinal;
    }

    if (dividirTeclado) {
      const maoDe = (it) =>
        maosManuais[it.origem] ||
        (it.altura && midiDe(it.altura) >= 60 ? "direita" : "esquerda");
      const alturasPorMao = (mao) =>
        c.itens.map((it) => ({
          alturas: it.t === "nota" && maoDe(it) === mao ? [it.altura] : [],
          ligaAnt: it.ligaAnt,
        }));
      const acsDireita = acidentesVisiveis(alturasPorMao("direita"), alts);
      const acsEsquerda = acidentesVisiveis(alturasPorMao("esquerda"), alts);
      const direita = [];
      const esquerda = [];
      c.itens.forEach((it, k) => {
        const mao = maoDe(it);
        const descanso = { t: "pausa", dur: it.dur };
        direita.push(notaPlano(mao === "direita" ? it : descanso, acsDireita[k], "treble", melodiaCheia, esc.extensao));
        esquerda.push(notaPlano(mao === "esquerda" ? it : descanso, acsEsquerda[k], "bass", melodiaCheia, esc.extensao));
      });
      const acsAcompanhamento = acidentesParaItens(ac.itens, alts);
      const acompanhamentoEsquerda = ac.itens.map((it, k) =>
        notaPlano(it, acsAcompanhamento[k], "bass", ac.cheio, null),
      );
      pautas = [[direita], [esquerda, acompanhamentoEsquerda]];
    } else {
      const acs = acidentesVisiveis(
        c.itens.map((it) => ({ alturas: it.altura ? [it.altura] : [], ligaAnt: it.ligaAnt })),
        alts,
      );
      pautas = [c.itens.map((it, k) => notaPlano(it, acs[k], "treble", melodiaCheia, esc.extensao))];
      if (duasPautas) {
        const acsE = acidentesParaItens(ac.itens, alts);
        pautas.push(ac.itens.map((it, k) => notaPlano(it, acsE[k], "bass", ac.cheio, null)));
      }
    }
    return {
      numero: c.numero,
      barraInicio: c.barraInicio,
      barraFim: c.barraFim,
      volta: c.volta,
      pautas,
    };
  });

  let texto = [];
  if (partitura.opcoes.mostrarTexto) {
    texto = partitura.opcoes.textoManual
      ? linhasDoTextoManual(partitura.opcoes.textoManual)
      : gerarTextoNotas(compassos, partitura.opcoes);
  }

  return {
    id: partitura.id,
    numero: partitura.numero,
    titulo: partitura.titulo,
    autor: partitura.autor,
    compasso: `${partitura.compasso.num}/${partitura.compasso.den}`,
    armadura: tonalidadeLetras(esc.armadura),
    claves: instr.claves,
    compassos: compassosPlano,
    texto,
    avisos: esc.avisos,
    playback: montarPlayback(compassos, compassosPlano, partitura, instr, duasPautas),
  };
}

/** Notas para tocar (som real), com ritornelos desdobrados. Tempo em segundos. */
function montarPlayback(compassos, compassosPlano, partitura, instr, duasPautas) {
  const segPorTick = 60 / (partitura.andamento || 90) / 48;
  const modoConcerto = partitura.adaptacao?.versao === 1 && partitura.adaptacao.modoNotacao === "concerto";
  const desloc = modoConcerto ? 0 : -instr.transposicao.semitons + instr.somOitava;
  const cap = ticksDoCompasso(partitura.compasso);
  const notas = [];
  let t = 0;
  for (const i of ordemDeExecucao(compassos)) {
    const c = compassos[i];
    for (const it of c.itens) {
      if (it.t !== "nota") continue;
      const midi = midiDe(it.altura) + desloc;
      const anterior = notas[notas.length - 1];
      if (it.ligaAnt && anterior && anterior.midi === midi && anterior.voz === 0) {
        anterior.dur += it.ticks * segPorTick;
      } else {
        notas.push({ inicio: (t + it.inicio) * segPorTick, dur: it.ticks * segPorTick, midi, voz: 0, evento: it.evento });
      }
    }
    if (duasPautas) {
      let pos = t;
      const pautaBaixa = partitura.adaptacao?.versao === 1 && instr.separarMaos
        ? compassosPlano[i].pautas[1][1]
        : compassosPlano[i].pautas[1];
      for (const n of pautaBaixa) {
        const ticks = n.compassoInteiro ? c.ocupado : TICKS_VF[n.dur] * (n.pontos ? 1.5 : 1);
        for (const m of n.midis) notas.push({ inicio: pos * segPorTick, dur: ticks * segPorTick, midi: m + desloc, voz: 1 });
        pos += ticks;
      }
    }
    t += c.completo ? cap : c.ocupado;
  }
  notas.sort((a, b) => a.inicio - b.inicio || a.voz - b.voz);
  return { notas, programa: instr.programaMidi, duracao: t * segPorTick, andamento: partitura.andamento };
}

const TICKS_VF = { w: 192, h: 96, q: 48, 8: 24, 16: 12, 32: 6 };
