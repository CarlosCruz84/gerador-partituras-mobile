// Teclado de piano na tela: cada tecla insere o nome da nota (padrão do caderno)
// com a duração escolhida. Inclui pausa, ponto, ligadura, barra e apagar.
import { Pressable, ScrollView, Text, View } from "react-native";
import { useEstilos } from "../estilos";
import { NOMES_FIGURAS } from "../nucleo/duracoes.js";
import { nomePt } from "../nucleo/notas.js";
import { Opcoes } from "./basicos";

const BRANCAS = [0, 1, 2, 3, 4, 5, 6];
const PRETAS = { 0: 1, 1: 1, 3: 1, 4: 1, 5: 1 }; // passos com sustenido depois
const LARG = 44;

export const DURACOES = [
  { valor: 1, rotulo: "𝅝", acessivel: "semibreve" },
  { valor: 2, rotulo: "𝅗𝅥", acessivel: "mínima" },
  { valor: 4, rotulo: "♩", acessivel: "semínima" },
  { valor: 8, rotulo: "♪", acessivel: "colcheia" },
  { valor: 16, rotulo: "𝅘𝅥𝅯", acessivel: "semicolcheia" },
];

export default function PianoVirtual({ aoInserir, aoApagar, duracao, aoMudarDuracao, padrao = 4, oitavas = [3, 4, 5] }) {
  const { e, cores } = useEstilos();
  const sufixoDur = (dur) => (dur === padrao ? "" : `/${dur}`);
  const tocar = (passo, alter, oitava) => aoInserir(`${nomePt({ passo, alter, oitava })}${sufixoDur(duracao)}`);

  return (
    <View>
      <Opcoes rotulo={`Duração: ${NOMES_FIGURAS[duracao]}`} opcoes={DURACOES} valor={duracao} aoMudar={aoMudarDuracao} />
      <ScrollView horizontal style={{ marginTop: 10 }} contentContainerStyle={{ paddingBottom: 4 }}>
        {oitavas.map((oitava) => (
          <View key={oitava} style={{ flexDirection: "row", position: "relative", height: 130 }}>
            {BRANCAS.map((p) => (
              <Pressable
                key={p}
                accessibilityRole="button"
                accessibilityLabel={`Inserir ${nomePt({ passo: p, alter: 0, oitava })}`}
                onPress={() => tocar(p, 0, oitava)}
                style={({ pressed }) => ({
                  width: LARG,
                  height: 130,
                  borderWidth: 1,
                  borderColor: "#888",
                  backgroundColor: pressed ? "#cfd8ff" : "#fff",
                  justifyContent: "flex-end",
                  alignItems: "center",
                  paddingBottom: 6,
                })}
              >
                <Text style={{ fontSize: 11, color: "#333" }}>{nomePt({ passo: p, alter: 0, oitava })}</Text>
              </Pressable>
            ))}
            {BRANCAS.filter((p) => PRETAS[p]).map((p) => (
              <Pressable
                key={`p${p}`}
                accessibilityRole="button"
                accessibilityLabel={`Inserir ${nomePt({ passo: p, alter: 1, oitava })}`}
                onPress={() => tocar(p, 1, oitava)}
                style={({ pressed }) => ({
                  position: "absolute",
                  left: (p + 1) * LARG - 14,
                  width: 28,
                  height: 80,
                  backgroundColor: pressed ? "#4a5aa8" : "#1d1d1d",
                  borderRadius: 3,
                  zIndex: 2,
                })}
              />
            ))}
          </View>
        ))}
      </ScrollView>
      <View style={[e.linha, { marginTop: 10 }]}>
        {[
          { r: "Pausa", t: `P${sufixoDur(duracao)}` },
          { r: "Ponto", t: ".", junto: true },
          { r: "Ligadura", t: "~", junto: true },
          { r: "Barra |", t: "|" },
          { r: "Nova linha", t: "\n", junto: true },
        ].map((b) => (
          <Pressable key={b.r} accessibilityRole="button" onPress={() => aoInserir(b.t, b.junto)} style={e.chip}>
            <Text style={e.chipTexto}>{b.r}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Apagar a última nota" onPress={aoApagar} style={[e.chip, { borderColor: cores.errado }]}>
          <Text style={[e.chipTexto, { color: cores.errado }]}>⌫ Apagar</Text>
        </Pressable>
      </View>
    </View>
  );
}
