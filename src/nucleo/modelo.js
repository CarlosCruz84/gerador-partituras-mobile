// Modelo de dados da partitura.
//
// Partitura (salva no histórico):
// {
//   id, numero, titulo, autor,
//   instrumento: id do instrumento que recebe a escrita,
//   adaptacao?: { versao, partituraOriginalId, instrumentoOriginal, instrumentoDestino, modoNotacao, extensaoMaxima? }
//   compasso: { num, den },          // 4/4, 3/4, 2/4, 6/8...
//   armadura: 0,                     // em quintas (som real): -1 = FÁ maior, 2 = RÉ maior
//   andamento: 90,                   // semínimas por minuto
//   eventos: [Evento],               // sequência em SOM REAL, como digitada
//   opcoes: { ... ver OPCOES_PADRAO },
//   criadaEm, atualizadaEm
// }
//
// Evento:
//   { t: "nota",  altura: {passo, alter, oitava}, dur: {valor, pontos}, ligada, cifra?, frase }
//   { t: "pausa", dur, cifra?, frase }
//   { t: "cifra", simbolo, tempos|null, frase }   (só antes de prepararEventos)
//   { t: "barra", tipo: "simples" | "dupla" | "repInicio" | "repFim" }
//   { t: "volta", n: 1 | 2 }   { t: "fimVolta" }
//   { t: "secao", titulo }
import { lerCifra, notasDoAcorde } from "./cifras.js";
import { ticksDe, ticksDoCompasso, ticksDoTempo, ticksParaFiguras } from "./duracoes.js";

export const OPCOES_PADRAO = {
  mostrarTexto: true, // texto das notas abaixo da pauta
  textoManual: null, // texto editado à mão (substitui o automático)
  ajustarExtensao: true, // muda de oitava para caber no instrumento
  transporSemitons: 0, // transposição de tom pedida pelo usuário
  maosManuais: {}, // distribuição manual das notas na pauta dupla do teclado adaptado
  simplificar: false, // modo iniciante
  limiarLonga: 144, // ticks a partir dos quais a nota ganha ".." no texto (144 = mínima pontuada)
  repeticoesPorExtenso: false, // no texto: true escreve as repetições por extenso; false usa ||: :||
  frasesAutomaticas: 4, // compassos por linha de texto quando não há quebras de linha
};

export function novaPartitura(campos = {}) {
  const agora = new Date().toISOString();
  return {
    id: campos.id || `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    numero: 1,
    titulo: "Nova música",
    autor: "",
    instrumento: "flauta",
    compasso: { num: 4, den: 4 },
    armadura: 0,
    andamento: 90,
    eventos: [],
    ...campos,
    opcoes: { ...OPCOES_PADRAO, ...(campos.opcoes || {}) },
    criadaEm: campos.criadaEm || agora,
    atualizadaEm: agora,
  };
}

/**
 * Resolve as cifras: com notas, cada cifra vai para a nota seguinte;
 * só com cifras, cada uma vira um arpejo (1 compasso, ou "tempos" tempos).
 */
export function prepararEventos(eventos, compasso) {
  const temNotas = eventos.some((e) => e.t === "nota" || e.t === "pausa");
  const saida = [];
  if (temNotas) {
    let pendente = null;
    for (let indice = 0; indice < eventos.length; indice++) {
      const e = eventos[indice];
      if (e.t === "cifra") pendente = e.simbolo;
      else if ((e.t === "nota" || e.t === "pausa") && pendente) {
        saida.push({ ...e, cifra: pendente, origem: indice });
        pendente = null;
      } else saida.push({ ...e, origem: indice });
    }
    return saida;
  }
  const tempo = ticksDoTempo(compasso);
  const figuraTempo = { valor: compasso.den, pontos: 0 };
  for (let indice = 0; indice < eventos.length; indice++) {
    const e = eventos[indice];
    if (e.t !== "cifra") {
      saida.push({ ...e, origem: indice });
      continue;
    }
    const cifra = lerCifra(e.simbolo);
    const total = e.tempos ? e.tempos * tempo : ticksDoCompasso(compasso);
    const tons = notasDoAcorde(cifra, 4);
    const ciclo = [...tons.slice(0, 3), { ...tons[0], oitava: tons[0].oitava + 1 }];
    const n = Math.max(1, Math.round(total / tempo));
    for (let k = 0; k < n; k++) {
      saida.push({
        t: "nota",
        altura: ciclo[k % (compasso.num === 3 ? 3 : ciclo.length)],
        dur: figuraTempo,
        ligada: false,
        frase: e.frase,
        origem: indice,
        ...(k === 0 ? { cifra: e.simbolo } : {}),
      });
    }
  }
  return saida;
}

/** Duração total (ticks) de uma lista de eventos. */
export function duracaoTotal(eventos) {
  return eventos.reduce((s, e) => s + (e.dur ? ticksDe(e.dur) : 0), 0);
}

/** Troca a duração de um evento por ticks quaisquer, dividindo em notas ligadas se preciso. */
export function eventosComTicks(base, ticks) {
  const figuras = ticksParaFiguras(ticks);
  return figuras.map((dur, k) => ({
    ...base,
    dur,
    ligada: base.t === "nota" ? (k < figuras.length - 1 ? true : !!base.ligada) : undefined,
    ...(k > 0 ? { cifra: undefined } : {}),
  }));
}
