// Pré-visualização da partitura: um WebView com o motor (VexFlow) embutido.
// Expõe pela ref: desenhar(dados), tocar(playback), parar() e htmlImpressao() → Promise<string>.
import { forwardRef, useCallback, useImperativeHandle, useRef } from "react";
import { WebView } from "react-native-webview";
import { MOTOR_HTML } from "../gerado/motorHtml";

const Visualizador = forwardRef(function Visualizador({ aoDesenhar, aoTerminarPlayback, aoErro, estilo }, ref) {
  const web = useRef(null);
  const pronto = useRef(false);
  const pendente = useRef(null);
  const pedidos = useRef(new Map());

  const enviar = useCallback((msg) => {
    if (!pronto.current) {
      if (msg.tipo === "desenhar") pendente.current = msg;
      return;
    }
    // O JSON é seguro como literal de JavaScript; "<" escapado evita fechar tags.
    const js = `window.receber(${JSON.stringify(msg).replace(/</g, "\\u003c")});true;`;
    web.current?.injectJavaScript(js);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      desenhar: (dados) => enviar({ tipo: "desenhar", dados }),
      tocar: (playback) => enviar({ tipo: "tocar", playback }),
      parar: () => enviar({ tipo: "parar" }),
      htmlImpressao: () =>
        new Promise((resolve, reject) => {
          const pedido = String(Date.now() + Math.random());
          pedidos.current.set(pedido, { resolve, reject });
          enviar({ tipo: "html", pedido });
          setTimeout(() => {
            if (pedidos.current.delete(pedido)) reject(new Error("A partitura ainda não terminou de ser desenhada."));
          }, 15000);
        }),
    }),
    [enviar],
  );

  function aoMensagem(evento) {
    let msg;
    try {
      msg = JSON.parse(evento.nativeEvent.data);
    } catch {
      return;
    }
    if (msg.tipo === "pronto") {
      pronto.current = true;
      if (pendente.current) {
        const p = pendente.current;
        pendente.current = null;
        enviar(p);
      }
    } else if (msg.tipo === "desenhado") aoDesenhar?.(msg);
    else if (msg.tipo === "fimPlayback") aoTerminarPlayback?.();
    else if (msg.tipo === "html") {
      const p = pedidos.current.get(msg.pedido);
      if (p) {
        pedidos.current.delete(msg.pedido);
        p.resolve(msg.html);
      }
    } else if (msg.tipo === "erro") aoErro?.(msg.mensagem);
  }

  return (
    <WebView
      ref={web}
      originWhitelist={["*"]}
      source={{ html: MOTOR_HTML }}
      onMessage={aoMensagem}
      javaScriptEnabled
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback
      scalesPageToFit
      setBuiltInZoomControls
      setDisplayZoomControls={false}
      style={[{ flex: 1, backgroundColor: "#d9dce1" }, estilo]}
      onContentProcessDidTerminate={() => web.current?.reload()}
    />
  );
});

export default Visualizador;
