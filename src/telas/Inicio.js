// Tela inicial: histórico de partituras salvas e montagem do caderno para imprimir.
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Botao, Mensagem } from "../componentes/basicos";
import { useEstilos } from "../estilos";
import { instrumento } from "../nucleo/instrumentos.js";

export default function Inicio({ partituras, selecionadas, aoSelecionar, aoNova, aoAbrir, aoAdaptar, aoExcluir, aoImprimir, aoCarregarExemplos }) {
  const { e, cores } = useEstilos();
  const marcadas = partituras.filter((p) => selecionadas.has(p.id));

  return (
    <ScrollView contentContainerStyle={e.pagina}>
      <Text style={e.titulo} accessibilityRole="header">
        Gerador de Partituras
      </Text>
      <Text style={e.textoSuave}>Digite as notas ou as cifras e o app monta a partitura no padrão do caderno de flauta, pronta para imprimir.</Text>
      <Botao titulo="+ Nova partitura" onPress={aoNova} estilo={{ marginTop: 16 }} />

      <Text style={e.subtitulo} accessibilityRole="header">
        Minhas partituras
      </Text>
      {partituras.length === 0 ? (
        <View style={e.cartao}>
          <Text style={e.texto}>Nenhuma partitura salva ainda.</Text>
          <Botao secundario titulo="Carregar as músicas de exemplo" onPress={aoCarregarExemplos} estilo={{ marginTop: 12 }} />
        </View>
      ) : (
        <>
          <Text style={[e.textoSuave, { marginBottom: 8 }]}>Marque as músicas que vão para o caderno impresso (várias por página).</Text>
          {partituras.map((p) => {
            const marcada = selecionadas.has(p.id);
            return (
              <View key={p.id} style={[e.cartaoToque, { flexDirection: "row", alignItems: "center", gap: 12 }]}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: marcada }}
                  accessibilityLabel={`Incluir ${p.titulo} no caderno`}
                  onPress={() => aoSelecionar(p.id)}
                  hitSlop={10}
                  style={{ width: 28, height: 28, borderRadius: 6, borderWidth: 2, borderColor: cores.destaque, backgroundColor: marcada ? cores.destaque : "transparent", alignItems: "center", justifyContent: "center" }}
                >
                  {marcada ? <Text style={{ color: cores.sobreDestaque, fontWeight: "700" }}>✓</Text> : null}
                </Pressable>
                <Pressable style={{ flex: 1 }} onPress={() => aoAbrir(p)} accessibilityRole="button" accessibilityLabel={`Abrir ${p.titulo}`}>
                  <Text style={[e.texto, { fontWeight: "700" }]}>
                    {p.numero}. {p.titulo}
                    {p.autor ? ` (${p.autor})` : ""}
                  </Text>
                  <Text style={e.textoSuave}>
                    {p.adaptacao
                      ? `${instrumento(p.adaptacao.instrumentoOriginal).nomeCurto} → ${instrumento(p.instrumento, "adaptacao").nomeCurto}`
                      : instrumento(p.instrumento).nomeCurto}
                    {" · "}{p.compasso.num}/{p.compasso.den} · {new Date(p.atualizadaEm).toLocaleDateString("pt-BR")}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Adaptar ${p.titulo} para outro instrumento`}
                  hitSlop={10}
                  onPress={() => aoAdaptar(p)}
                >
                  <Text style={{ color: cores.destaque, fontSize: 13, fontWeight: "700" }}>Adaptar</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Excluir ${p.titulo}`}
                  hitSlop={10}
                  onPress={() =>
                    Alert.alert("Excluir partitura", `Excluir “${p.titulo}”? Não dá para desfazer.`, [
                      { text: "Cancelar", style: "cancel" },
                      { text: "Excluir", style: "destructive", onPress: () => aoExcluir(p.id) },
                    ])
                  }
                >
                  <Text style={{ color: cores.errado, fontSize: 18 }}>🗑</Text>
                </Pressable>
              </View>
            );
          })}
          {marcadas.length ? (
            <Botao titulo={`Imprimir caderno (${marcadas.length})`} onPress={aoImprimir} estilo={{ marginTop: 8 }} />
          ) : (
            <Mensagem tipo="aviso">Marque ao menos uma música para imprimir o caderno.</Mensagem>
          )}
        </>
      )}
      <Text style={[e.textoSuave, { marginTop: 24 }]}>Suas partituras ficam só neste aparelho.</Text>
    </ScrollView>
  );
}
