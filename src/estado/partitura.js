// Ligação entre o texto digitado (fonte da verdade no app) e o modelo/plano.
import { EXEMPLOS } from "../nucleo/exemplos.js";
import { novaPartitura } from "../nucleo/modelo.js";
import { lerTexto } from "../nucleo/parser.js";
import { planejar } from "../nucleo/plano.js";
import { serializar } from "../nucleo/serializar.js";

export function padroesDe(p) {
  return { valor: p.opcoes?.duracaoPadrao || 4, oitava: 4 };
}

/** Partitura com os eventos lidos do texto. */
export function comEventos(p) {
  const eventos = lerTexto(p.texto || "", padroesDe(p)).eventos.map((evento, origem) => ({ ...evento, origem }));
  return { ...p, eventos };
}

/** Plano pronto para o motor, ou { erro } com mensagem amigável. */
export function planejarSeguro(p) {
  const leitura = lerTexto(p.texto || "", padroesDe(p));
  if (leitura.erros.length) return { erro: "Há trechos inválidos nas notas. Corrija na aba Notas." };
  if (leitura.formato === "vazio") return { erro: "Ainda não há notas." };
  try {
    return { plano: planejar({ ...p, eventos: leitura.eventos }) };
  } catch (e) {
    return { erro: `Não consegui montar a partitura: ${e.message}` };
  }
}

/** Atualiza o texto a partir de eventos editados na tela de revisão. */
export function textoDosEventos(eventos, p) {
  return serializar(eventos, padroesDe(p).valor);
}

export function exemplosComoPartituras() {
  return EXEMPLOS.map((ex) => novaPartitura({ ...ex, texto: ex.texto, id: `exemplo-${ex.numero}` }));
}
