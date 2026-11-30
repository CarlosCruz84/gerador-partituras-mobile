import { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Botao, Mensagem, Opcoes } from "../componentes/basicos";
import { useEstilos } from "../estilos";
import { LISTA_INSTRUMENTOS, instrumento } from "../nucleo/instrumentos.js";

export default function Adaptacao({ partitura, aoCancelar, aoContinuar }) {
  const { e } = useEstilos();
  const [destino, setDestino] = useState(null);
  const [modoNotacao, setModoNotacao] = useState("escrita");
  const [extensaoMaxima, setExtensaoMaxima] = useState(partitura.adaptacao.extensaoMaxima || 90);
  const origem = instrumento(partitura.adaptacao.instrumentoOriginal);
  const destinos = useMemo(
    () => LISTA_INSTRUMENTOS.filter((item) => item.id !== partitura.adaptacao.instrumentoOriginal),
    [partitura.adaptacao.instrumentoOriginal],
  );

  return (
    <ScrollView contentContainerStyle={e.pagina}>
      <Text style={e.titulo}>Adaptar para outro instrumento</Text>
      <Text style={e.textoSuave}>
        A partitura original será mantida. A nova versão será salva separadamente.
      </Text>
      <View style={e.cartao}>
        <Text style={e.rotulo}>Instrumento original</Text>
        <Text style={e.texto}>{origem.nome}</Text>
      </View>
      <Opcoes
        rotulo="Instrumento de destino"
        opcoes={destinos.map((item) => ({ valor: item.id, rotulo: item.nomeCurto }))}
        valor={destino}
        aoMudar={setDestino}
      />
      {destino ? (
        <>
          {destino === "saxofone-soprano" ? (
            <Opcoes
              rotulo="Extensão máxima do saxofone soprano"
              opcoes={[
                { valor: 90, rotulo: "Fá sustenido 6 (referência)" },
                { valor: 91, rotulo: "Sol 6 (conforme o modelo)" },
              ]}
              valor={extensaoMaxima}
              aoMudar={(extensaoMaxima) => setExtensaoMaxima(extensaoMaxima)}
            />
          ) : null}
          <Opcoes
            rotulo="Notação"
            opcoes={[
              { valor: "escrita", rotulo: "Escrita para o instrumento" },
              { valor: "concerto", rotulo: "Som real de concerto" },
            ]}
            valor={modoNotacao}
            aoMudar={setModoNotacao}
          />
          <Mensagem tipo="aviso">
            Notas fora da extensão serão sinalizadas; nenhuma nota será removida ou transposta de oitava sem sua ação.
          </Mensagem>
        </>
      ) : null}
      <View style={e.linha}>
        <Botao secundario titulo="Cancelar" onPress={aoCancelar} estilo={{ flex: 1 }} />
        <Botao
          titulo="Continuar para revisão"
          onPress={() => aoContinuar(destino, modoNotacao, destino === "saxofone-soprano" ? extensaoMaxima : undefined)}
          desativado={!destino}
          estilo={{ flex: 2 }}
        />
      </View>
    </ScrollView>
  );
}
