// Componentes simples reutilizados nas telas.
import { Pressable, Text, View } from "react-native";
import { useEstilos } from "../estilos";

export function Botao({ titulo, onPress, secundario, desativado, estilo, rotuloAcessivel }) {
  const { e } = useEstilos();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotuloAcessivel || titulo}
      accessibilityState={{ disabled: !!desativado }}
      disabled={desativado}
      onPress={onPress}
      style={({ pressed }) => [secundario ? e.botaoSecundario : e.botao, { opacity: desativado ? 0.45 : pressed ? 0.75 : 1 }, estilo]}
    >
      <Text style={secundario ? e.botaoSecundarioTexto : e.botaoTexto}>{titulo}</Text>
    </Pressable>
  );
}

/** Grupo de opções (uma escolhida). opcoes: [{ valor, rotulo }] */
export function Opcoes({ opcoes, valor, aoMudar, rotulo }) {
  const { e } = useEstilos();
  return (
    <View>
      {rotulo ? <Text style={e.rotulo}>{rotulo}</Text> : null}
      <View style={e.linha} accessibilityRole="radiogroup">
        {opcoes.map((o) => {
          const ativo = o.valor === valor;
          return (
            <Pressable
              key={String(o.valor)}
              accessibilityRole="radio"
              accessibilityState={{ selected: ativo }}
              accessibilityLabel={o.acessivel || o.rotulo}
              onPress={() => aoMudar(o.valor)}
              style={[e.chip, ativo && e.chipAtivo]}
            >
              <Text style={[e.chipTexto, ativo && e.chipTextoAtivo]}>{o.rotulo}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Interruptor({ rotulo, valor, aoMudar, ajuda }) {
  const { e, cores } = useEstilos();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: !!valor }}
      onPress={() => aoMudar(!valor)}
      style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 }}
    >
      <View
        style={{ width: 46, height: 28, borderRadius: 14, padding: 3, backgroundColor: valor ? cores.destaque : cores.borda, alignItems: valor ? "flex-end" : "flex-start" }}
      >
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff" }} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={e.texto}>{rotulo}</Text>
        {ajuda ? <Text style={e.textoSuave}>{ajuda}</Text> : null}
      </View>
    </Pressable>
  );
}

export function Mensagem({ tipo = "erro", children }) {
  const { e } = useEstilos();
  const caixa = { erro: e.erro, aviso: e.aviso, ok: e.ok }[tipo];
  const texto = { erro: e.erroTexto, aviso: e.avisoTexto, ok: e.okTexto }[tipo];
  return (
    <View style={caixa} accessibilityLiveRegion="polite">
      <Text style={texto}>{children}</Text>
    </View>
  );
}

/** Barra superior com "voltar" e ações. */
export function Barra({ titulo, aoVoltar, children }) {
  const { e, cores } = useEstilos();
  return (
    <View style={e.barra}>
      {aoVoltar ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={aoVoltar} hitSlop={12} style={{ padding: 6 }}>
          <Text style={{ color: cores.destaque, fontSize: 22, fontWeight: "700" }}>‹</Text>
        </Pressable>
      ) : null}
      <Text style={e.barraTitulo} numberOfLines={1}>
        {titulo}
      </Text>
      {children}
    </View>
  );
}
