// Divide a sequência de eventos em compassos, ligando as notas que atravessam a barra.
//
// Compasso: {
//   numero, itens: [Item], completo,
//   barraInicio: null | "repInicio",
//   barraFim: "simples" | "dupla" | "repFim" | "final",
//   volta: null | { n, inicio, fim }
// }
// Item: { t: "nota"|"pausa", altura?, dur, ticks, inicio, ligaProx, ligaAnt, cifra?, frase, secao?, evento }
import { ticksDe, ticksDoCompasso, ticksParaFiguras } from "./duracoes.js";

export function dividirEmCompassos(eventos, compasso) {
  const cap = ticksDoCompasso(compasso);
  const compassos = [];
  let voltaAtual = null;
  let secaoPendente = null;
  let atual = novo();

  function novo() {
    return { itens: [], ocupado: 0, barraInicio: null, barraFim: "simples", volta: voltaAtual ? { n: voltaAtual } : null };
  }
  function fechar(barraFim = "simples") {
    if (!atual.itens.length) return false;
    atual.barraFim = barraFim;
    compassos.push(atual);
    atual = novo();
    return true;
  }
  function marcarUltimo(barraFim) {
    if (!fechar(barraFim) && compassos.length) compassos[compassos.length - 1].barraFim = barraFim;
  }

  eventos.forEach((e, indice) => {
    switch (e.t) {
      case "nota":
      case "pausa": {
        const total = ticksDe(e.dur);
        const pedacos = [];
        let resto = total;
        while (resto > 0) {
          if (atual.ocupado >= cap) fechar();
          const parte = Math.min(resto, cap - atual.ocupado);
          const figuras = parte === total ? [e.dur] : ticksParaFiguras(parte);
          for (const dur of figuras) {
            const ticks = ticksDe(dur);
            const item = {
              t: e.t,
              dur,
              ticks,
              inicio: atual.ocupado,
              frase: e.frase ?? 0,
              evento: indice,
              origem: e.origem ?? indice,
            };
            if (e.t === "nota") item.altura = e.altura;
            atual.itens.push(item);
            atual.ocupado += ticks;
            pedacos.push(item);
          }
          resto -= parte;
        }
        if (e.cifra) pedacos[0].cifra = e.cifra;
        if (secaoPendente) {
          pedacos[0].secao = secaoPendente;
          secaoPendente = null;
        }
        if (e.t === "nota") {
          pedacos.forEach((p, k) => (p.ligaProx = k < pedacos.length - 1 || !!e.ligada));
        }
        break;
      }
      case "barra":
        if (e.tipo === "repInicio") {
          fechar();
          atual.barraInicio = "repInicio";
        } else if (e.tipo === "repFim") {
          marcarUltimo("repFim");
          if (voltaAtual === 1) {
            voltaAtual = null;
            atual.volta = null;
          }
        } else marcarUltimo(e.tipo);
        break;
      case "volta":
        fechar();
        voltaAtual = e.n;
        atual.volta = { n: e.n };
        break;
      case "fimVolta":
        fechar();
        voltaAtual = null;
        atual.volta = null;
        break;
      case "secao":
        secaoPendente = e.titulo;
        break;
      default:
        break;
    }
  });
  fechar();
  if (compassos.length) {
    const ultimo = compassos[compassos.length - 1];
    if (ultimo.barraFim === "simples" || ultimo.barraFim === "dupla") ultimo.barraFim = "final";
  }

  // Ligaduras de chegada, marcas de início/fim das casas e numeração.
  let anterior = null;
  for (const c of compassos) {
    for (const it of c.itens) {
      if (it.t === "nota") {
        it.ligaAnt = !!(anterior && anterior.ligaProx);
        anterior = it;
      } else if (anterior) {
        anterior.ligaProx = false; // ligadura não atravessa pausa
        anterior = null;
      }
    }
  }
  compassos.forEach((c, k) => {
    c.completo = c.ocupado === cap;
    if (c.volta) {
      const ant = compassos[k - 1];
      const prox = compassos[k + 1];
      c.volta.inicio = !(ant && ant.volta && ant.volta.n === c.volta.n);
      c.volta.fim = !(prox && prox.volta && prox.volta.n === c.volta.n);
    }
  });
  const anacruse = compassos.length > 1 && !compassos[0].completo;
  compassos.forEach((c, k) => (c.numero = anacruse ? k : k + 1));
  return compassos;
}

/** Ordem de execução dos compassos, desdobrando ritornelos e casas 1/2. */
export function ordemDeExecucao(compassos) {
  const ordem = [];
  const repetidos = new Set();
  let inicioRep = 0;
  let segundaVez = false;
  let i = 0;
  while (i < compassos.length && ordem.length < 10000) {
    const c = compassos[i];
    if (c.barraInicio === "repInicio" && !segundaVez) inicioRep = i;
    const pular = c.volta && (c.volta.n === 1 ? segundaVez : !segundaVez);
    if (!pular) {
      ordem.push(i);
      if (c.barraFim === "repFim" && !repetidos.has(i)) {
        repetidos.add(i);
        segundaVez = true;
        i = inicioRep;
        continue;
      }
      if (c.barraFim === "repFim") segundaVez = false;
      if (c.volta && c.volta.n === 2 && c.volta.fim) segundaVez = false;
    }
    i++;
  }
  return ordem;
}
