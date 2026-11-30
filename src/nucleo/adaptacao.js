import { novaPartitura } from "./modelo.js";
import { instrumento } from "./instrumentos.js";
import { lerTexto } from "./parser.js";
import { serializar } from "./serializar.js";
import { transporAltura } from "./notas.js";
import { escreverParaInstrumento } from "./transposicao.js";

/**
 * Cria uma cópia independente e normaliza a escrita antiga para a altura sonora
 * que o app reproduzia. A partitura de origem nunca é alterada.
 */
export function criarPartituraAdaptada(origem, numero) {
  const leitura = lerTexto(origem.texto || "", {
    valor: origem.opcoes?.duracaoPadrao || 4,
    oitava: 4,
  });
  if (leitura.erros.length || leitura.formato === "vazio") {
    throw new Error("Corrija as notas da partitura original antes de adaptá-la.");
  }

  let eventos = leitura.eventos;
  if (!origem.adaptacao) {
    const config = instrumento(origem.instrumento);
    const escritaOriginal = escreverParaInstrumento({
      ...origem,
      eventos,
      opcoes: { ...origem.opcoes, transporSemitons: 0, simplificar: false },
    });
    const deslocamentoOitavas = escritaOriginal.oitavas + config.somOitava / 12;
    if (deslocamentoOitavas) {
      const intervalo = { passos: 7 * deslocamentoOitavas, semitons: 12 * deslocamentoOitavas };
      eventos = eventos.map((evento) =>
        evento.t === "nota" ? { ...evento, altura: transporAltura(evento.altura, intervalo) } : evento,
      );
    }
  }
  const texto = serializar(eventos, origem.opcoes?.duracaoPadrao || 4);
  const campos = { ...origem };
  delete campos.id;
  delete campos.criadaEm;
  delete campos.atualizadaEm;

  return novaPartitura({
    ...campos,
    numero,
    texto,
    titulo: `${origem.titulo} (adaptada)`,
    eventos,
    opcoes: {
      ...origem.opcoes,
      ajustarExtensao: false,
      textoManual: null,
      maosManuais: {},
    },
    adaptacao: {
      versao: 1,
      partituraOriginalId: origem.id,
      tituloOriginal: origem.titulo,
      instrumentoOriginal: origem.instrumento,
      instrumentoDestino: null,
      modoNotacao: "escrita",
    },
  });
}
