// Tela de revisão: prévia ao vivo, playback, edição das notas, ajustes e texto.
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { Botao, Interruptor, Mensagem, Opcoes } from "../componentes/basicos";
import CamposMusica from "../componentes/CamposMusica";
import EditorEventos from "../componentes/EditorEventos";
import EditorNotas from "../componentes/EditorNotas";
import Visualizador from "../componentes/Visualizador";
import { useEstilos } from "../estilos";
import { comEventos, planejarSeguro, textoDosEventos } from "../estado/partitura";
import { LISTA_INSTRUMENTOS } from "../nucleo/instrumentos.js";
import { textoParaEdicao } from "../nucleo/textoNotas.js";
import { escreverParaInstrumento } from "../nucleo/transposicao.js";
import { exportarMIDI, exportarMusicXML } from "../servicos/arquivos";

const ABAS = [
  { valor: "notas", rotulo: "Notas" },
  { valor: "ajustes", rotulo: "Ajustes" },
  { valor: "texto", rotulo: "Texto" },
];

export default function Revisao({ partitura, aoMudar, aoGerar }) {
  const { e } = useEstilos();
  const vis = useRef(null);
  const [aba, setAba] = useState("notas");
  const [tocando, setTocando] = useState(false);
  const [erroMotor, setErroMotor] = useState("");
  const [erroExport, setErroExport] = useState("");
  const [resultado, setResultado] = useState(() => planejarSeguro(partitura));
  const op = partitura.opcoes;
  const mudarOpcoes = (o) => aoMudar({ opcoes: { ...op, ...o } });

  // Replaneja e redesenha um instante depois da última mudança.
  useEffect(() => {
    const t = setTimeout(() => {
      const r = planejarSeguro(partitura);
      setResultado(r);
      if (r.plano) vis.current?.desenhar({ musicas: [r.plano], pagina: { orientacao: "retrato" }, destacarFora: true, mostrarNumeroPagina: false });
    }, 350);
    return () => clearTimeout(t);
  }, [partitura]);

  const comEv = useMemo(() => comEventos(partitura), [partitura]);
  const escrita = useMemo(() => {
    try {
      return escreverParaInstrumento(comEv);
    } catch {
      return null;
    }
  }, [comEv]);

  function tocar() {
    if (!resultado.plano) return;
    if (tocando) {
      vis.current?.parar();
      setTocando(false);
    } else {
      vis.current?.tocar(resultado.plano.playback);
      setTocando(true);
    }
  }

  async function exportar(fn) {
    setErroExport("");
    try {
      await fn(comEv);
    } catch (ex) {
      setErroExport(ex.message);
    }
  }

  const textoAutomatico = resultado.plano && !op.textoManual ? textoParaEdicao(resultado.plano.texto) : "";

  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: "42%" }}>
        <Visualizador
          ref={vis}
          aoTerminarPlayback={() => setTocando(false)}
          aoErro={(m) => setErroMotor(m)}
          aoDesenhar={() => setErroMotor("")}
        />
      </View>
      <ScrollView contentContainerStyle={e.pagina} keyboardShouldPersistTaps="handled">
        <View style={e.linha}>
          <Botao titulo={tocando ? "■ Parar" : "▶ Ouvir"} onPress={tocar} desativado={!resultado.plano} estilo={{ flex: 1 }} />
          <Botao titulo="Gerar partitura" onPress={aoGerar} desativado={!resultado.plano} estilo={{ flex: 1.4 }} />
        </View>
        {resultado.erro ? <Mensagem>{resultado.erro}</Mensagem> : null}
        {erroMotor ? <Mensagem>Erro ao desenhar: {erroMotor}</Mensagem> : null}
        {escrita && escrita.oitavas ? (
          <Mensagem tipo="ok">
            Melodia {escrita.oitavas > 0 ? "subiu" : "desceu"} {Math.abs(escrita.oitavas)} oitava(s) para caber no instrumento.
          </Mensagem>
        ) : null}
        {escrita && escrita.avisos.length ? (
          <Mensagem tipo="aviso">
            {escrita.avisos.length} nota(s) fora da extensão (em vermelho):{"\n"}
            {escrita.avisos.slice(0, 5).map((a) => `• ${a.mensagem}`).join("\n")}
            {"\n"}Dica: use “Transpor” na aba Ajustes ou edite essas notas.
          </Mensagem>
        ) : null}

        <View style={{ marginTop: 14 }}>
          <Opcoes opcoes={ABAS} valor={aba} aoMudar={setAba} />
        </View>

        {aba === "notas" ? (
          <View style={{ marginTop: 8 }}>
            <EditorEventos
              eventos={comEv.eventos}
              partitura={partitura}
              intervalo={escrita?.intervalo}
              aoMudar={(eventos) => aoMudar({ texto: textoDosEventos(eventos, partitura) })}
            />
            <View style={{ marginTop: 16 }}>
              <EditorNotas texto={partitura.texto} aoMudar={(texto) => aoMudar({ texto })} duracaoPadrao={op.duracaoPadrao || 4} />
            </View>
          </View>
        ) : null}

        {aba === "ajustes" ? (
          <View>
            <Opcoes rotulo="Instrumento" opcoes={LISTA_INSTRUMENTOS.map((i) => ({ valor: i.id, rotulo: i.nomeCurto }))} valor={partitura.instrumento} aoMudar={(instrumento) => aoMudar({ instrumento })} />
            <CamposMusica partitura={partitura} aoMudar={aoMudar} />
            <Text style={e.rotulo}>Transpor tom: {op.transporSemitons > 0 ? "+" : ""}{op.transporSemitons} semitom(ns)</Text>
            <View style={e.linha}>
              <Botao secundario titulo="− ½ tom" onPress={() => mudarOpcoes({ transporSemitons: op.transporSemitons - 1 })} />
              <Botao secundario titulo="+ ½ tom" onPress={() => mudarOpcoes({ transporSemitons: op.transporSemitons + 1 })} />
              <Botao secundario titulo="Original" onPress={() => mudarOpcoes({ transporSemitons: 0 })} desativado={!op.transporSemitons} />
            </View>
            <Interruptor rotulo="Ajustar oitava ao instrumento" ajuda="Sobe ou desce a melodia inteira para caber na extensão." valor={op.ajustarExtensao} aoMudar={(v) => mudarOpcoes({ ajustarExtensao: v })} />
            <Interruptor rotulo="Modo iniciante" ajuda="Troca semicolcheias por colcheias (ritmo mais simples)." valor={op.simplificar} aoMudar={(v) => mudarOpcoes({ simplificar: v })} />
          </View>
        ) : null}

        {aba === "texto" ? (
          <View>
            <Interruptor rotulo="Mostrar o texto das notas abaixo da pauta" valor={op.mostrarTexto} aoMudar={(v) => mudarOpcoes({ mostrarTexto: v })} />
            {op.mostrarTexto ? (
              <>
                <Interruptor
                  rotulo="Escrever as repetições por extenso"
                  ajuda="Desligado, usa ||: e :|| como no caderno."
                  valor={op.repeticoesPorExtenso}
                  aoMudar={(v) => mudarOpcoes({ repeticoesPorExtenso: v })}
                />
                <Opcoes
                  rotulo="Marcar com “..” as notas a partir de"
                  opcoes={[
                    { valor: 96, rotulo: "mínima" },
                    { valor: 144, rotulo: "mínima pontuada" },
                    { valor: 192, rotulo: "semibreve" },
                    { valor: 10000, rotulo: "nunca" },
                  ]}
                  valor={op.limiarLonga}
                  aoMudar={(v) => mudarOpcoes({ limiarLonga: v })}
                />
                <Text style={e.rotulo}>Texto impresso (pode editar à vontade)</Text>
                <TextInput
                  style={[e.campoNotas, { minHeight: 180 }]}
                  multiline
                  autoCapitalize="characters"
                  autoCorrect={false}
                  value={op.textoManual ?? textoAutomatico}
                  onChangeText={(t) => mudarOpcoes({ textoManual: t })}
                  accessibilityLabel="Texto das notas impresso abaixo da pauta"
                />
                {op.textoManual != null ? (
                  <Botao secundario titulo="Voltar ao texto automático" onPress={() => mudarOpcoes({ textoManual: null })} estilo={{ marginTop: 10 }} />
                ) : (
                  <Text style={[e.textoSuave, { marginTop: 6 }]}>Gerado da partitura. Ao editar, o texto deixa de acompanhar as mudanças nas notas.</Text>
                )}
              </>
            ) : null}
          </View>
        ) : null}

        <Text style={e.subtitulo}>Exportar esta música</Text>
        <View style={e.linha}>
          <Botao secundario titulo="MusicXML" onPress={() => exportar(exportarMusicXML)} desativado={!resultado.plano} />
          <Botao secundario titulo="MIDI" onPress={() => exportar(exportarMIDI)} desativado={!resultado.plano} />
        </View>
        {erroExport ? <Mensagem>{erroExport}</Mensagem> : null}
      </ScrollView>
    </View>
  );
}
