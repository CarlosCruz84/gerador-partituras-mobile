// Componente raiz: navegação simples por etapas
// início → digitação → instrumento → revisão → impressão.
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useCallback, useEffect, useState } from "react";
import { Alert, BackHandler, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { Barra, Botao } from "./src/componentes/basicos";
import { useEstilos } from "./src/estilos";
import { exemplosComoPartituras } from "./src/estado/partitura";
import { novaPartitura } from "./src/nucleo/modelo.js";
import { instrumento } from "./src/nucleo/instrumentos.js";
import { criarPartituraAdaptada } from "./src/nucleo/adaptacao.js";
import { excluirPartitura, listarPartituras, proximoNumero, salvarPartitura } from "./src/servicos/historico";
import Digitacao from "./src/telas/Digitacao";
import Adaptacao from "./src/telas/Adaptacao";
import { EscolhaInstrumento } from "./src/telas/Entrada";
import Impressao from "./src/telas/Impressao";
import Inicio from "./src/telas/Inicio";
import Revisao from "./src/telas/Revisao";

export default function App() {
  return (
    <SafeAreaProvider>
      <Aplicativo />
    </SafeAreaProvider>
  );
}

const TITULOS = {
  digitacao: "Nova partitura",
  instrumento: "Instrumento",
  revisao: "Revisão",
  impressao: "Imprimir",
  adaptacao: "Adaptar instrumento",
};

function Aplicativo() {
  const { e, cores } = useEstilos();
  const margens = useSafeAreaInsets();
  const [pilha, setPilha] = useState(["inicio"]);
  const [partituras, setPartituras] = useState(() => listarPartituras());
  const [selecionadas, setSelecionadas] = useState(new Set());
  const [atual, setAtual] = useState(null);
  const [paraImprimir, setParaImprimir] = useState([]);
  const tela = pilha[pilha.length - 1];

  const recarregar = useCallback(() => setPartituras(listarPartituras()), []);
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(cores.fundo).catch(() => {});
  }, [cores.fundo]);

  const ir = (t) => setPilha((p) => [...p, t]);
  const voltar = useCallback(() => {
    if (pilha.length <= 1) return false;
    setPilha((p) => p.slice(0, -1));
    return true;
  }, [pilha.length]);

  useEffect(() => {
    const s = BackHandler.addEventListener("hardwareBackPress", voltar);
    return () => s.remove();
  }, [voltar]);

  const mudarAtual = (campos) => setAtual((p) => ({ ...p, ...campos }));

  function nova() {
    setAtual(novaPartitura({ numero: proximoNumero(), texto: "", titulo: "" }));
    ir("digitacao");
  }

  function abrir(p) {
    setAtual({ ...p, texto: p.texto ?? "" });
    setPilha(["inicio", "revisao"]);
  }

  function adaptar(p) {
    try {
      setAtual(criarPartituraAdaptada(p, proximoNumero()));
      ir("adaptacao");
    } catch (erro) {
      Alert.alert("Não foi possível adaptar", erro.message);
    }
  }

  function gerar() {
    const salva = salvarPartitura(atual);
    setAtual(salva);
    recarregar();
    setSelecionadas((s) => new Set(s).add(salva.id));
    setParaImprimir([salva]);
    ir("impressao");
  }

  function carregarExemplos() {
    exemplosComoPartituras().forEach(salvarPartitura);
    recarregar();
  }

  function alternarSelecao(id) {
    setSelecionadas((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  let conteudo = null;
  switch (tela) {
    case "inicio":
      conteudo = (
        <Inicio
          partituras={partituras}
          selecionadas={selecionadas}
          aoSelecionar={alternarSelecao}
          aoNova={nova}
          aoAbrir={abrir}
          aoAdaptar={adaptar}
          aoExcluir={(id) => {
            excluirPartitura(id);
            recarregar();
          }}
          aoImprimir={() => {
            setParaImprimir(partituras.filter((p) => selecionadas.has(p.id)));
            ir("impressao");
          }}
          aoCarregarExemplos={carregarExemplos}
        />
      );
      break;
    case "digitacao":
      conteudo = <Digitacao partitura={atual} aoMudar={mudarAtual} aoContinuar={() => ir("instrumento")} />;
      break;
    case "instrumento":
      conteudo = (
        <EscolhaInstrumento
          aoEscolher={(instrumento) => {
            mudarAtual({ instrumento });
            ir("revisao");
          }}
        />
      );
      break;
    case "adaptacao":
      conteudo = (
        <Adaptacao
          partitura={atual}
          aoCancelar={voltar}
          aoContinuar={(instrumentoDestino, modoNotacao, extensaoMaxima) => {
            const nome = instrumento(instrumentoDestino, "adaptacao", { extensaoMaxima }).nomeCurto;
            setAtual((p) => ({
              ...p,
              instrumento: instrumentoDestino,
              titulo: `${p.adaptacao.tituloOriginal} (${nome})`,
              adaptacao: { ...p.adaptacao, instrumentoDestino, modoNotacao, extensaoMaxima },
            }));
            ir("revisao");
          }}
        />
      );
      break;
    case "revisao":
      conteudo = <Revisao partitura={atual} aoMudar={mudarAtual} aoGerar={gerar} />;
      break;
    case "impressao":
      conteudo = <Impressao partituras={paraImprimir} />;
      break;
    default:
      break;
  }

  return (
    <View style={[e.app, { paddingTop: margens.top, paddingBottom: margens.bottom }]}>
      <StatusBar style={cores.escuro ? "light" : "dark"} />
      {tela !== "inicio" ? (
        <Barra titulo={tela === "revisao" && atual?.titulo ? atual.titulo : TITULOS[tela]} aoVoltar={voltar}>
          {tela === "revisao" ? (
            <Botao
              secundario
              titulo="Salvar"
              onPress={() => {
                setAtual(salvarPartitura(atual));
                recarregar();
              }}
              estilo={{ minHeight: 38, paddingVertical: 6 }}
            />
          ) : null}
        </Barra>
      ) : null}
      {conteudo}
    </View>
  );
}
