// Entrada por digitação: dados da música + notas/cifras com teclado de piano.
import { ScrollView, Text } from "react-native";
import { Botao, Mensagem, Opcoes } from "../componentes/basicos";
import CamposMusica from "../componentes/CamposMusica";
import EditorNotas, { useLeitura } from "../componentes/EditorNotas";
import { DURACOES } from "../componentes/PianoVirtual";
import { useEstilos } from "../estilos";

export default function Digitacao({ partitura, aoMudar, aoContinuar }) {
  const { e } = useEstilos();
  const padrao = partitura.opcoes.duracaoPadrao || 4;
  const leitura = useLeitura(partitura.texto, padrao);
  const pode = leitura.formato !== "vazio" && !leitura.erros.length && partitura.titulo.trim();

  return (
    <ScrollView contentContainerStyle={e.pagina} keyboardShouldPersistTaps="handled">
      <CamposMusica partitura={partitura} aoMudar={aoMudar} />
      <Opcoes
        rotulo="Duração padrão (quando a nota não diz)"
        opcoes={DURACOES.slice(1, 4)}
        valor={padrao}
        aoMudar={(v) => aoMudar({ opcoes: { ...partitura.opcoes, duracaoPadrao: v } })}
      />
      <EditorNotas texto={partitura.texto} aoMudar={(texto) => aoMudar({ texto })} duracaoPadrao={padrao} />
      {!partitura.titulo.trim() ? <Mensagem tipo="aviso">Dê um título à música.</Mensagem> : null}
      <Botao titulo="Continuar" onPress={aoContinuar} desativado={!pode} estilo={{ marginTop: 16 }} />
      {leitura.erros.length ? <Text style={[e.textoSuave, { marginTop: 6 }]}>Corrija os trechos destacados para continuar.</Text> : null}
    </ScrollView>
  );
}
