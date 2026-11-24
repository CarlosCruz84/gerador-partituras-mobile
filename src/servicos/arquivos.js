// Impressão, PDF, MusicXML e MIDI: grava no cache do app e abre o compartilhamento.
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { paraMIDI, paraMusicXML } from "../nucleo/exportar.js";
import { planejar } from "../nucleo/plano.js";

const A4_PONTOS = { largura: 595, altura: 842 };

function nomeArquivo(titulo, extensao) {
  const base = (titulo || "partitura")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `${base || "partitura"}.${extensao}`;
}

function gravar(nome, conteudo) {
  const arquivo = new File(Paths.cache, nome);
  if (arquivo.exists) arquivo.delete();
  arquivo.create();
  arquivo.write(conteudo);
  return arquivo.uri;
}

async function compartilhar(uri, mimeType, titulo) {
  if (!(await Sharing.isAvailableAsync())) throw new Error("O compartilhamento não está disponível neste aparelho.");
  await Sharing.shareAsync(uri, { mimeType, dialogTitle: titulo });
}

export async function imprimir(html, orientacao) {
  await Print.printAsync({ html, orientation: orientacao === "paisagem" ? Print.Orientation.landscape : Print.Orientation.portrait });
}

export async function exportarPDF(html, orientacao, titulo) {
  const paisagem = orientacao === "paisagem";
  const { uri } = await Print.printToFileAsync({
    html,
    width: paisagem ? A4_PONTOS.altura : A4_PONTOS.largura,
    height: paisagem ? A4_PONTOS.largura : A4_PONTOS.altura,
    margins: { left: 0, right: 0, top: 0, bottom: 0 },
  });
  const destino = new File(Paths.cache, nomeArquivo(titulo, "pdf"));
  if (destino.exists) destino.delete();
  new File(uri).move(destino);
  await compartilhar(destino.uri, "application/pdf", "Exportar PDF");
}

export async function exportarMusicXML(partitura) {
  const uri = gravar(nomeArquivo(partitura.titulo, "musicxml"), paraMusicXML(partitura));
  await compartilhar(uri, "application/vnd.recordare.musicxml+xml", "Exportar MusicXML");
}

export async function exportarMIDI(partitura) {
  const uri = gravar(nomeArquivo(partitura.titulo, "mid"), paraMIDI(planejar(partitura).playback));
  await compartilhar(uri, "audio/midi", "Exportar MIDI");
}
