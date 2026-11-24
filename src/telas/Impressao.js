// Pré-visualização do caderno (várias músicas por página), opções de página,
// Imprimir e exportar PDF.
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { Botao, Mensagem, Opcoes } from "../componentes/basicos";
import Visualizador from "../componentes/Visualizador";
import { useEstilos } from "../estilos";
import { planejarSeguro } from "../estado/partitura";
import { exportarPDF, imprimir } from "../servicos/arquivos";

const MARGENS = {
  estreita: { sup: 10, dir: 10, inf: 12, esq: 10 },
  normal: { sup: 18, dir: 16, inf: 18, esq: 16 },
  larga: { sup: 25, dir: 25, inf: 25, esq: 25 },
};

export default function Impressao({ partituras }) {
  const { e, cores } = useEstilos();
  const vis = useRef(null);
  const [orientacao, setOrientacao] = useState("retrato");
  const [margem, setMargem] = useState("normal");
  const [escala, setEscala] = useState(0.7);
  const [primeira, setPrimeira] = useState("1");
  const [paginas, setPaginas] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const { planos, problemas } = useMemo(() => {
    const ordenadas = [...partituras].sort((a, b) => (Number(a.numero) || 0) - (Number(b.numero) || 0));
    const planos = [];
    const problemas = [];
    for (const p of ordenadas) {
      const r = planejarSeguro(p);
      if (r.plano) planos.push(r.plano);
      else problemas.push(`${p.titulo}: ${r.erro}`);
    }
    return { planos, problemas };
  }, [partituras]);

  useEffect(() => {
    vis.current?.desenhar({
      musicas: planos,
      pagina: { formato: "A4", orientacao, margensMm: MARGENS[margem] },
      escala,
      primeiraPagina: Number(primeira) || 1,
    });
  }, [planos, orientacao, margem, escala, primeira]);

  async function acao(tipo) {
    setOcupado(true);
    setErro("");
    try {
      const html = await vis.current.htmlImpressao();
      const titulo = planos.length === 1 ? planos[0].titulo : "caderno-de-partituras";
      if (tipo === "imprimir") await imprimir(html, orientacao);
      else await exportarPDF(html, orientacao, titulo);
    } catch (ex) {
      if (!/cancel/i.test(ex.message)) setErro(ex.message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: "55%" }}>
        <Visualizador ref={vis} aoDesenhar={(m) => setPaginas(m.paginas)} aoErro={setErro} />
      </View>
      <ScrollView contentContainerStyle={e.pagina}>
        <Text style={e.textoSuave}>
          {planos.length} música(s) · {paginas} página(s) A4 · Arraste e use dois dedos para ampliar a prévia.
        </Text>
        <View style={[e.linha, { marginTop: 10 }]}>
          <Botao titulo="🖨 Imprimir" onPress={() => acao("imprimir")} desativado={ocupado || !planos.length} estilo={{ flex: 1 }} />
          <Botao secundario titulo="Exportar PDF" onPress={() => acao("pdf")} desativado={ocupado || !planos.length} estilo={{ flex: 1 }} />
        </View>
        {erro ? <Mensagem>{erro}</Mensagem> : null}
        {problemas.map((p) => (
          <Mensagem key={p} tipo="aviso">
            Ficou de fora — {p}
          </Mensagem>
        ))}
        <Opcoes rotulo="Papel" opcoes={[{ valor: "A4", rotulo: "A4" }]} valor="A4" aoMudar={() => {}} />
        <Opcoes
          rotulo="Orientação"
          opcoes={[
            { valor: "retrato", rotulo: "Retrato" },
            { valor: "paisagem", rotulo: "Paisagem" },
          ]}
          valor={orientacao}
          aoMudar={setOrientacao}
        />
        <Opcoes
          rotulo="Margens"
          opcoes={[
            { valor: "estreita", rotulo: "Estreitas" },
            { valor: "normal", rotulo: "Normais" },
            { valor: "larga", rotulo: "Largas" },
          ]}
          valor={margem}
          aoMudar={setMargem}
        />
        <Opcoes
          rotulo="Tamanho da pauta"
          opcoes={[
            { valor: 0.6, rotulo: "Pequena" },
            { valor: 0.7, rotulo: "Média" },
            { valor: 0.85, rotulo: "Grande" },
          ]}
          valor={escala}
          aoMudar={setEscala}
        />
        <Text style={e.rotulo}>Número da primeira página</Text>
        <TextInput
          style={[e.campo, { width: 100 }]}
          keyboardType="number-pad"
          value={primeira}
          onChangeText={(t) => setPrimeira(t.replace(/\D/g, ""))}
          accessibilityLabel="Número da primeira página"
          placeholderTextColor={cores.textoSuave}
        />
      </ScrollView>
    </View>
  );
}
