// Campo de texto das notas/cifras com teclado de piano e validação ao vivo.
import { useMemo, useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";
import { useEstilos } from "../estilos";
import { lerTexto } from "../nucleo/parser.js";
import { Mensagem } from "./basicos";
import PianoVirtual from "./PianoVirtual";

const NOMES_FORMATO = {
  notas: "nomes das notas",
  cifras: "cifras (cada uma vira um compasso de arpejo)",
  misto: "notas com cifras acima da pauta",
};

export default function EditorNotas({ texto, aoMudar, duracaoPadrao = 4 }) {
  const { e, cores } = useEstilos();
  const [duracao, setDuracao] = useState(duracaoPadrao);
  const selecao = useRef({ start: texto.length, end: texto.length });
  const leitura = useMemo(() => lerTexto(texto, { valor: duracaoPadrao, oitava: 4 }), [texto, duracaoPadrao]);
  const linhasTexto = texto.split("\n");

  function inserir(trecho, junto) {
    const { start, end } = selecao.current;
    const antes = texto.slice(0, start);
    const depois = texto.slice(end);
    const espaco = !junto && antes && !/[\s]$/.test(antes) ? " " : "";
    const novo = antes + espaco + trecho + depois;
    const pos = (antes + espaco + trecho).length;
    selecao.current = { start: pos, end: pos };
    aoMudar(novo);
  }

  function apagar() {
    const { start } = selecao.current;
    const antes = texto.slice(0, start).replace(/\s*\S+\s*$/, "");
    const novo = antes + (antes && texto.slice(start) ? " " : "") + texto.slice(start).replace(/^\s+/, "");
    selecao.current = { start: antes.length, end: antes.length };
    aoMudar(novo);
  }

  return (
    <View>
      <Text style={e.rotulo}>Notas ou cifras (uma frase por linha)</Text>
      <TextInput
        style={e.campoNotas}
        multiline
        autoCapitalize="characters"
        autoCorrect={false}
        spellCheck={false}
        value={texto}
        onChangeText={aoMudar}
        onSelectionChange={(ev) => (selecao.current = ev.nativeEvent.selection)}
        placeholder={"SI SI DÓ4 RÉ4 | RÉ4 DÓ4 SI LÁ\nou: C Am Dm G7"}
        placeholderTextColor={cores.textoSuave}
        accessibilityLabel="Notas ou cifras"
        accessibilityHint="Digite os nomes das notas, como SOL LÁ SI DÓ4, ou cifras como C Dm G7"
      />
      {leitura.erros.length ? (
        <View style={e.erro} accessibilityLiveRegion="polite">
          {leitura.erros.slice(0, 8).map((er, k) => (
            <View key={k} style={{ marginBottom: 6 }}>
              <Text style={[e.erroTexto, { fontWeight: "700" }]}>Linha {er.linha + 1}:</Text>
              <Text style={e.erroTexto}>
                {linhasTexto[er.linha].slice(0, er.inicio)}
                <Text style={{ backgroundColor: cores.errado, color: "#fff", fontWeight: "700" }}>{linhasTexto[er.linha].slice(er.inicio, er.fim)}</Text>
                {linhasTexto[er.linha].slice(er.fim)}
              </Text>
              <Text style={e.erroTexto}>{er.erro}</Text>
            </View>
          ))}
          {leitura.erros.length > 8 ? <Text style={e.erroTexto}>… e mais {leitura.erros.length - 8} erro(s).</Text> : null}
        </View>
      ) : leitura.formato !== "vazio" ? (
        <Mensagem tipo="ok">Reconhecido: {NOMES_FORMATO[leitura.formato]}.</Mensagem>
      ) : null}
      <View style={{ marginTop: 12 }}>
        <PianoVirtual aoInserir={inserir} aoApagar={apagar} duracao={duracao} aoMudarDuracao={setDuracao} padrao={duracaoPadrao} />
      </View>
      <Text style={[e.textoSuave, { marginTop: 12 }]}>
        Dicas: DÓ4 = oitava de cima · FÁ# sustenido · SIb bemol · SOL/8 colcheia · DÓ4/2. mínima pontuada · MI.. nota longa · P pausa · ~ ligadura ·
        ||: :|| ritornelo · [1] [2] casas · [C] cifra sobre a nota · linha terminada em “:” vira subtítulo.
      </Text>
    </View>
  );
}

export function useLeitura(texto, duracaoPadrao) {
  return useMemo(() => lerTexto(texto, { valor: duracaoPadrao || 4, oitava: 4 }), [texto, duracaoPadrao]);
}
