// Leitor do texto digitado: nomes das notas (padrão do caderno) e cifras.
//
// Sintaxe (maiúsculas/minúsculas e acentos tanto faz):
//   SOL  LÁ  SI  DÓ4  RÉ4        notas; o sufixo é a oitava do caderno (DÓ4 = oitava acima)
//   FÁ#  SIb  DÓ#4               sustenido (#) e bemol (b)
//   SOL/8  DÓ4/2.  MI/16         duração após "/": 1 2 4 8 16 32, com pontos
//   MI..                         nota longa (o dobro da duração padrão), como no caderno
//   SI.                          nota pontuada (duração padrão)
//   DÓ4/2~ DÓ4/4                 ligadura (~) com a nota seguinte
//   P  P/8  -  PAUSA/2           pausas
//   |  ||  ||:  :||              barra, barra dupla, início e fim de ritornelo
//   [1] ... :||  [2] ... ]       casas 1 e 2
//   [C] SOL MI  ou  C SOL MI     cifra acima da nota seguinte
//   C  Dm  G7  Am:2  F#m         só cifras: vira arpejo (cada cifra dura 1 compasso;
//                                ":2" = 2 tempos)
//   Especial:                    linha terminada em ":" = subtítulo de seção
// Cada linha do texto é uma frase: vira uma linha do texto impresso abaixo da pauta.
import { lerCifra } from "./cifras.js";
import { VALORES } from "./duracoes.js";
import { NOMES_BUSCA, oitavaDoSufixo } from "./notas.js";

export const PADROES = { valor: 4, oitava: 4 };

/** Remove acentos mantendo um caractere por caractere (os índices continuam valendo). */
function normalizar(linha) {
  let s = "";
  for (const c of linha) {
    const sem = c.normalize("NFD").replace(/[̀-ͯ]/g, "");
    s += (sem[0] || c).toUpperCase();
  }
  return s;
}

const RE_NOTA = /^(DO|RE|MI|FA|SOL|LA|SI)(##|#|♯|BB|B|♭)?(\d)?(?:\/(\d+)(\.{0,2}))?(\.{1,2})?(~)?/;
const RE_PAUSA = /^(PAUSA|P|-|𝄽)(?:\/(\d+)(\.{0,2}))?(?![A-Z0-9])/;
const RE_SECAO = /^[^|[\]~/]*[A-Za-zÀ-ú][^|[\]~/]*:$/;

function acidenteDe(s) {
  if (!s) return 0;
  if (s === "##") return 2;
  if (s === "BB") return -2;
  return s === "#" || s === "♯" ? 1 : -1;
}

/**
 * Lê o texto e devolve:
 *   formato: "notas" | "cifras" | "misto" | "vazio"
 *   eventos: lista de eventos (ver modelo.js)
 *   tokens:  cada pedaço reconhecido, com linha/início/fim e erro (se houver)
 *   erros:   só os tokens com erro, com mensagem em português
 */
export function lerTexto(texto, padroes = PADROES) {
  const tokens = [];
  const eventos = [];
  let frase = -1;
  const linhas = texto.replace(/\r/g, "").split("\n");

  linhas.forEach((linhaOriginal, numLinha) => {
    const original = linhaOriginal;
    const N = normalizar(original);
    const aparada = original.trim();
    if (!aparada) return;

    // Subtítulo de seção ("Especial:")
    if (RE_SECAO.test(aparada) && !RE_NOTA.test(normalizar(aparada))) {
      const titulo = aparada.slice(0, -1).trim();
      eventos.push({ t: "secao", titulo });
      tokens.push({ texto: aparada, linha: numLinha, inicio: original.indexOf(aparada), fim: original.length, tipo: "secao" });
      return;
    }

    frase += 1;
    let i = 0;
    const registrar = (tipo, ini, fim, extra = {}) => {
      const tk = { texto: original.slice(ini, fim), linha: numLinha, inicio: ini, fim, tipo, ...extra };
      tokens.push(tk);
      return tk;
    };

    while (i < original.length) {
      const c = original[i];
      if (/[\s,;]/.test(c)) {
        i++;
        continue;
      }
      const resto = N.slice(i);
      const restoOrig = original.slice(i);
      let m;

      // Barras e ritornelos
      if ((m = /^(\|\|:|:\|\||\|\||\|)/.exec(resto))) {
        const tipo = { "||:": "repInicio", ":||": "repFim", "||": "dupla", "|": "simples" }[m[1]];
        eventos.push({ t: "barra", tipo });
        registrar("barra", i, i + m[1].length);
        i += m[1].length;
        continue;
      }

      // Casas 1/2, cifra entre colchetes e fim de casa
      if (c === "[") {
        const fecha = original.indexOf("]", i);
        if (fecha < 0) {
          registrar("erro", i, original.length, { erro: "Colchete “[” sem “]”." });
          i = original.length;
          continue;
        }
        const dentro = original.slice(i + 1, fecha).trim();
        if (/^[12]\.?$/.test(dentro)) {
          eventos.push({ t: "volta", n: Number(dentro[0]) });
          registrar("volta", i, fecha + 1);
        } else {
          const cifra = lerCifra(dentro);
          if (cifra) {
            eventos.push({ t: "cifra", simbolo: cifra.simbolo, tempos: null, frase });
            registrar("cifra", i, fecha + 1);
          } else {
            registrar("erro", i, fecha + 1, { erro: `“${dentro}” não é uma cifra válida (ex.: C, Dm, G7, F#m).` });
          }
        }
        i = fecha + 1;
        continue;
      }
      if (c === "]") {
        eventos.push({ t: "fimVolta" });
        registrar("fimVolta", i, i + 1);
        i++;
        continue;
      }

      // Pausa
      if ((m = RE_PAUSA.exec(resto))) {
        const dur = lerDuracao(m[2], m[3], padroes);
        if (dur.erro) registrar("erro", i, i + m[0].length, { erro: dur.erro });
        else {
          eventos.push({ t: "pausa", dur, frase });
          registrar("pausa", i, i + m[0].length);
        }
        i += m[0].length;
        continue;
      }

      // Nota
      if ((m = RE_NOTA.exec(resto))) {
        const [todo, nome, acid, sufixo, valorTxt, pontosDur, pontosSoltos, liga] = m;
        const fim = i + todo.length;
        // Evita confundir "DOM" ou "SIMPLES" com notas: o que vem depois precisa ser separador.
        const depois = N[fim];
        if (depois && /[A-Z]/.test(depois) && !/^(DO|RE|MI|FA|SOL|LA|SI)/.test(N.slice(fim))) {
          const fimPalavra = proximoSeparador(original, i);
          registrar("erro", i, fimPalavra, { erro: `Não reconheci “${original.slice(i, fimPalavra)}”.` });
          i = fimPalavra;
          continue;
        }
        let dur;
        if (valorTxt) dur = lerDuracao(valorTxt, pontosDur, padroes);
        else if (pontosSoltos === "..") dur = { valor: Math.max(1, padroes.valor / 2), pontos: 0 };
        else if (pontosSoltos === ".") dur = { valor: padroes.valor, pontos: 1 };
        else dur = { valor: padroes.valor, pontos: 0 };
        if (dur.erro) {
          registrar("erro", i, fim, { erro: dur.erro });
        } else {
          const passo = NOMES_BUSCA.indexOf(nome);
          const oitava = sufixo != null ? oitavaDoSufixo(sufixo) : padroes.oitava;
          if (sufixo != null && (oitava < 1 || oitava > 8)) {
            registrar("erro", i, fim, { erro: `Oitava “${sufixo}” fora do alcance.` });
          } else {
            eventos.push({ t: "nota", altura: { passo, alter: acidenteDe(acid), oitava }, dur, ligada: !!liga, frase });
            registrar("nota", i, fim);
          }
        }
        i = fim;
        continue;
      }

      // Cifra solta (C, Dm, G7, Am:2)
      const fimCifra = proximoSeparador(original, i);
      const pedaco = restoOrig.slice(0, fimCifra - i);
      const [simb, temposTxt] = pedaco.split(":");
      const cifra = lerCifra(simb);
      if (cifra && (temposTxt === undefined || /^\d+$/.test(temposTxt))) {
        eventos.push({ t: "cifra", simbolo: cifra.simbolo, tempos: temposTxt ? Number(temposTxt) : null, frase, solta: true });
        registrar("cifra", i, fimCifra);
      } else {
        registrar("erro", i, fimCifra, { erro: `Não reconheci “${pedaco}”. Use nomes de notas (DÓ, RÉ, MI...) ou cifras (C, Dm, G7).` });
      }
      i = fimCifra;
    }
  });

  const temNotas = eventos.some((e) => e.t === "nota" || e.t === "pausa");
  const temCifras = eventos.some((e) => e.t === "cifra");
  const formato = !temNotas && !temCifras ? "vazio" : temNotas && temCifras ? "misto" : temNotas ? "notas" : "cifras";
  const erros = tokens.filter((t) => t.tipo === "erro");
  return { formato, eventos, tokens, erros };
}

function proximoSeparador(texto, i) {
  let j = i;
  while (j < texto.length && !/[\s|,;]/.test(texto[j])) j++;
  return j;
}

function lerDuracao(valorTxt, pontosTxt, padroes) {
  if (!valorTxt) return { valor: padroes.valor, pontos: pontosTxt ? pontosTxt.length : 0 };
  const valor = Number(valorTxt);
  if (!VALORES.includes(valor)) return { erro: `Duração “/${valorTxt}” inválida. Use /1, /2, /4, /8, /16 ou /32.` };
  return { valor, pontos: pontosTxt ? pontosTxt.length : 0 };
}
