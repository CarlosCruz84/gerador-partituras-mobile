// Título, autor, número, compasso, armadura e andamento.
import { Text, TextInput, View } from "react-native";
import { useEstilos } from "../estilos";
import { tonalidadePt } from "../nucleo/notas.js";
import { Opcoes } from "./basicos";

export const COMPASSOS = [
  { valor: "2/4", rotulo: "2/4" },
  { valor: "3/4", rotulo: "3/4" },
  { valor: "4/4", rotulo: "4/4" },
  { valor: "6/8", rotulo: "6/8" },
];

export const ARMADURAS = [-3, -2, -1, 0, 1, 2, 3, 4].map((q) => ({
  valor: q,
  rotulo: q === 0 ? "sem acidentes" : `${Math.abs(q)}${q > 0 ? "#" : "b"}`,
  acessivel: tonalidadePt(q),
}));

export default function CamposMusica({ partitura, aoMudar, mostrarTitulo = true }) {
  const { e, cores } = useEstilos();
  const c = partitura.compasso;
  return (
    <View>
      {mostrarTitulo ? (
        <>
          <Text style={e.rotulo}>Título</Text>
          <TextInput style={e.campo} value={partitura.titulo} onChangeText={(titulo) => aoMudar({ titulo })} accessibilityLabel="Título" placeholderTextColor={cores.textoSuave} />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={e.rotulo}>Autor (opcional)</Text>
              <TextInput style={e.campo} value={partitura.autor} onChangeText={(autor) => aoMudar({ autor })} placeholder="Ex.: Mozart" placeholderTextColor={cores.textoSuave} accessibilityLabel="Autor" />
            </View>
            <View style={{ width: 90 }}>
              <Text style={e.rotulo}>Número</Text>
              <TextInput
                style={e.campo}
                keyboardType="number-pad"
                value={String(partitura.numero ?? "")}
                onChangeText={(t) => aoMudar({ numero: t ? Number(t.replace(/\D/g, "")) : "" })}
                accessibilityLabel="Número da música no caderno"
              />
            </View>
          </View>
        </>
      ) : null}
      <Opcoes
        rotulo="Fórmula de compasso"
        opcoes={COMPASSOS}
        valor={`${c.num}/${c.den}`}
        aoMudar={(v) => {
          const [num, den] = v.split("/").map(Number);
          aoMudar({ compasso: { num, den } });
        }}
      />
      <Opcoes rotulo={`Armadura (${tonalidadePt(partitura.armadura)})`} opcoes={ARMADURAS} valor={partitura.armadura} aoMudar={(armadura) => aoMudar({ armadura })} />
      <Text style={e.rotulo}>Andamento (semínimas por minuto)</Text>
      <TextInput
        style={[e.campo, { width: 120 }]}
        keyboardType="number-pad"
        value={String(partitura.andamento)}
        onChangeText={(t) => aoMudar({ andamento: Math.min(240, Math.max(0, Number(t.replace(/\D/g, "")) || 0)) })}
        onBlur={() => partitura.andamento < 30 && aoMudar({ andamento: 30 })}
        accessibilityLabel="Andamento em batidas por minuto"
      />
    </View>
  );
}
