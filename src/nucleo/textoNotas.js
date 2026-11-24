// Texto das notas impresso abaixo da pauta, no padrão do caderno de flauta:
// MAIÚSCULAS, nomes em português, sufixo de oitava (DÓ4), "#"/"b", ".." nas notas
// longas, "||:" e ":||" nos ritornelos e subtítulos de seção ("Especial:").
import { ordemDeExecucao } from "./compassos.js";
import { nomePt } from "./notas.js";

/**
 * @param compassos  compassos já escritos para o instrumento
 * @param opcoes     { limiarLonga, frasesAutomaticas }
 * @returns [{ tipo: "linha" | "secao", texto }]
 */
export function gerarTextoNotas(compassos, opcoes = {}) {
  const limiar = opcoes.limiarLonga ?? 144;
  const extenso = !!opcoes.repeticoesPorExtenso;
  const porLinha = opcoes.frasesAutomaticas ?? 4;

  // Frases: as linhas digitadas; se veio tudo numa linha só, a cada N compassos.
  const frasesDigitadas = new Set();
  compassos.forEach((c) => c.itens.forEach((it) => frasesDigitadas.add(it.frase)));
  const automatica = frasesDigitadas.size <= 1 && porLinha > 0 && compassos.length > porLinha;

  const seq = [];
  const ordem = extenso ? ordemDeExecucao(compassos) : compassos.map((_, k) => k);
  ordem.forEach((indice, k) => {
    const c = compassos[indice];
    const fraseDoCompasso = (it) => (automatica ? Math.floor(k / porLinha) : it.frase);
    if (!extenso && c.barraInicio === "repInicio") seq.push({ tipo: "marca", texto: "||:", junto: "seguinte" });
    for (const it of c.itens) {
      if (it.secao && !seq.some((x) => x.tipo === "secao" && x.texto === `${it.secao}:`)) seq.push({ tipo: "secao", texto: `${it.secao}:` });
      if (it.t !== "nota") continue;
      const anterior = [...seq].reverse().find((x) => x.tipo === "nota");
      if (it.ligaAnt && anterior) {
        anterior.ticks += it.ticks;
        continue;
      }
      seq.push({ tipo: "nota", texto: nomePt(it.altura), ticks: it.ticks, frase: fraseDoCompasso(it) });
    }
    if (!extenso && c.barraFim === "repFim") seq.push({ tipo: "marca", texto: ":||", junto: "anterior" });
  });

  // Marcas de ritornelo ficam na frase da nota vizinha.
  seq.forEach((x, k) => {
    if (x.tipo !== "marca") return;
    const vizinha =
      x.junto === "seguinte"
        ? seq.slice(k + 1).find((y) => y.tipo === "nota")
        : [...seq.slice(0, k)].reverse().find((y) => y.tipo === "nota");
    x.frase = vizinha ? vizinha.frase : 0;
  });

  const linhas = [];
  let atual = null;
  const fecharLinha = () => {
    if (atual && atual.itens.length) linhas.push(atual);
    atual = null;
  };
  for (const x of seq) {
    if (x.tipo === "secao") {
      fecharLinha();
      linhas.push({ tipo: "secao", texto: x.texto });
      continue;
    }
    if (!atual || atual.frase !== x.frase) {
      fecharLinha();
      atual = { tipo: "linha", frase: x.frase, itens: [] };
    }
    atual.itens.push(x);
  }
  fecharLinha();

  return linhas.map((l) => {
    if (l.tipo === "secao") return l;
    const notas = l.itens.filter((x) => x.tipo === "nota");
    const ultima = notas[notas.length - 1];
    const texto = l.itens
      .map((x) => (x.tipo === "nota" && x !== ultima && x.ticks >= limiar ? `${x.texto}..` : x.texto))
      .join(" ");
    return { tipo: "linha", texto };
  });
}

/** Converte o texto editado à mão (uma linha por frase) para o formato de linhas. */
export function linhasDoTextoManual(texto) {
  return texto
    .replace(/\r/g, "")
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => ({ tipo: /^[^|]*:$/.test(t) ? "secao" : "linha", texto: t }));
}

export function textoParaEdicao(linhas) {
  return linhas.map((l) => l.texto).join("\n");
}
