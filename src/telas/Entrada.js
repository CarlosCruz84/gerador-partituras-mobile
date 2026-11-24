// Escolha do instrumento.
import { Pressable, ScrollView, Text, View } from "react-native";
import { useEstilos } from "../estilos";
import { LISTA_INSTRUMENTOS } from "../nucleo/instrumentos.js";

function Cartao({ titulo, descricao, icone, onPress }) {
  const { e } = useEstilos();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${titulo}. ${descricao}`} onPress={onPress} style={({ pressed }) => [e.cartaoToque, { opacity: pressed ? 0.7 : 1, flexDirection: "row", gap: 14, alignItems: "center" }]}>
      <Text style={{ fontSize: 30 }}>{icone}</Text>
      <View style={{ flex: 1 }}>
        <Text style={[e.texto, { fontWeight: "700" }]}>{titulo}</Text>
        <Text style={e.textoSuave}>{descricao}</Text>
      </View>
    </Pressable>
  );
}

export function EscolhaInstrumento({ aoEscolher }) {
  const { e } = useEstilos();
  const icones = { flauta: "🪈", clarineta: "🎷", teclado: "🎹" };
  const descricoes = {
    flauta: "Clave de Sol, DÓ a RÉ5 (padrão do caderno).",
    clarineta: "Partitura transposta (Sib), dentro da extensão da clarineta.",
    teclado: "Pauta dupla: melodia na clave de Sol e acordes das cifras na clave de Fá.",
  };
  return (
    <ScrollView contentContainerStyle={e.pagina}>
      <Text style={e.titulo}>Para qual instrumento?</Text>
      {LISTA_INSTRUMENTOS.map((i) => (
        <Cartao key={i.id} icone={icones[i.id] || "🎵"} titulo={i.nome} descricao={descricoes[i.id] || ""} onPress={() => aoEscolher(i.id)} />
      ))}
    </ScrollView>
  );
}
