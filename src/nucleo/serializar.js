// Eventos → texto digitável (o inverso do parser). Usado quando a partitura é
// editada na tela de revisão ou chega da foto/áudio, para o usuário ver e ajustar.
import { nomePt } from "./notas.js";

function duracaoTexto(dur, padrao) {
  if (dur.valor === padrao && !dur.pontos) return "";
  return `/${dur.valor}${".".repeat(dur.pontos || 0)}`;
}

export function serializar(eventos, padrao = 4) {
  const linhas = [];
  let linha = [];
  let fraseAtual = null;
  const quebrar = () => {
    if (linha.length) linhas.push(linha.join(" "));
    linha = [];
  };
  for (const e of eventos) {
    if ((e.t === "nota" || e.t === "pausa") && fraseAtual !== null && e.frase !== fraseAtual) quebrar();
    if (e.frase !== undefined) fraseAtual = e.frase;
    switch (e.t) {
      case "nota":
        linha.push(`${e.cifra ? `[${e.cifra}]` : ""}${nomePt(e.altura)}${duracaoTexto(e.dur, padrao)}${e.ligada ? "~" : ""}`);
        break;
      case "pausa":
        linha.push(`${e.cifra ? `[${e.cifra}]` : ""}P${duracaoTexto(e.dur, padrao)}`);
        break;
      case "cifra":
        linha.push(`${e.simbolo}${e.tempos ? `:${e.tempos}` : ""}`);
        break;
      case "barra":
        linha.push({ simples: "|", dupla: "||", repInicio: "||:", repFim: ":||" }[e.tipo]);
        break;
      case "volta":
        linha.push(`[${e.n}]`);
        break;
      case "fimVolta":
        linha.push("]");
        break;
      case "secao":
        quebrar();
        linhas.push(`${e.titulo}:`);
        break;
      default:
        break;
    }
  }
  quebrar();
  return linhas.join("\n");
}
