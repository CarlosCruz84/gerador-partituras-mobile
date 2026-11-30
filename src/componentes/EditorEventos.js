// Edição nota a nota: toque numa nota para mudar altura, oitava, duração, ponto,
// ligadura, trocar por pausa, inserir ou apagar. Notas fora da extensão ficam em vermelho.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useEstilos } from "../estilos";
import { NOMES_FIGURAS } from "../nucleo/duracoes.js";
import { instrumento } from "../nucleo/instrumentos.js";
import { alturaDoMidi, midiDe, nomePt } from "../nucleo/notas.js";
import { Opcoes } from "./basicos";
import { DURACOES } from "./PianoVirtual";

const FIG = { 1: "𝅝", 2: "𝅗𝅥", 4: "♩", 8: "♪", 16: "𝅘𝅥𝅯", 32: "𝅘𝅥𝅰" };

export default function EditorEventos({ eventos, aoMudar, aoMudarMaos, partitura, intervalo, extensao }) {
  const { e, cores } = useEstilos();
  const [sel, setSel] = useState(null);
  const instr = instrumento(
    partitura.instrumento,
    partitura.adaptacao?.versao === 1 ? "adaptacao" : "padrao",
    partitura.adaptacao,
  );
  const musicais = eventos.map((ev, i) => ({ ev, i })).filter(({ ev }) => ev.t === "nota" || ev.t === "pausa");
  const atual = sel != null ? eventos[sel] : null;

  const fora = (ev) => {
    if (ev.t !== "nota") return false;
    const m = midiDe(ev.altura) + (intervalo?.semitons || 0);
    const faixa = extensao || instr.extensao;
    return m < faixa.min || m > faixa.max;
  };

  function trocar(novo) {
    const lista = eventos.slice();
    lista[sel] = novo;
    aoMudar(lista);
  }
  function semitom(d) {
    trocar({ ...atual, altura: alturaDoMidi(midiDe(atual.altura) + d, d > 0 ? 1 : -1) });
  }
  function oitava(d) {
    trocar({ ...atual, altura: { ...atual.altura, oitava: atual.altura.oitava + d } });
  }
  function apagar() {
    const lista = eventos.slice();
    lista.splice(sel, 1);
    aoMudar(lista);
    setSel(null);
  }
  function duplicar() {
    const lista = eventos.slice();
    lista.splice(sel + 1, 0, { ...atual, cifra: undefined });
    aoMudar(lista);
    setSel(sel + 1);
  }
  function alternarPausa() {
    if (atual.t === "nota") trocar({ t: "pausa", dur: atual.dur, frase: atual.frase });
    else trocar({ t: "nota", altura: { passo: 0, alter: 0, oitava: 5 }, dur: atual.dur, ligada: false, frase: atual.frase });
  }

  return (
    <View>
      <Text style={e.textoSuave}>Toque numa nota para editá-la.</Text>
      <View style={[e.linha, { marginTop: 8, gap: 6 }]}>
        {musicais.map(({ ev, i }) => {
          const ativo = i === sel;
          const vermelho = fora(ev);
          return (
            <Pressable
              key={i}
              onPress={() => setSel(ativo ? null : i)}
              accessibilityRole="button"
              accessibilityLabel={`${ev.t === "pausa" ? "Pausa" : nomePt(ev.altura)}, ${NOMES_FIGURAS[ev.dur.valor]}${ev.dur.pontos ? " pontuada" : ""}${vermelho ? ", fora da extensão" : ""}`}
              style={[e.chip, { paddingHorizontal: 8, minHeight: 36 }, ativo && e.chipAtivo, vermelho && !ativo && { borderColor: cores.errado, borderWidth: 2 }]}
            >
              <Text style={[e.chipTexto, { fontSize: 14 }, ativo && e.chipTextoAtivo, vermelho && !ativo && { color: cores.errado }]}>
                {ev.t === "pausa" ? "P" : nomePt(ev.altura)} {FIG[ev.dur.valor]}
                {ev.dur.pontos ? "." : ""}
                {ev.ligada ? "⁀" : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {atual ? (
        <View style={[e.cartao, { marginTop: 12 }]}>
          <Text style={[e.texto, { fontWeight: "700" }]}>{atual.t === "pausa" ? "Pausa" : nomePt(atual.altura)}</Text>
          {partitura.adaptacao?.versao === 1 && instr.separarMaos && atual.t === "nota" ? (
            <Opcoes
              rotulo="Mão no teclado"
              opcoes={[
                { valor: "auto", rotulo: "Automático" },
                { valor: "direita", rotulo: "Direita" },
                { valor: "esquerda", rotulo: "Esquerda" },
              ]}
              valor={partitura.opcoes.maosManuais?.[atual.origem] || "auto"}
              aoMudar={(mao) => aoMudarMaos(atual.origem, mao)}
            />
          ) : null}
          {atual.t === "nota" ? (
            <View style={[e.linha, { marginTop: 8 }]}>
              {[
                ["½ tom ↓", () => semitom(-1)],
                ["½ tom ↑", () => semitom(1)],
                ["Oitava ↓", () => oitava(-1)],
                ["Oitava ↑", () => oitava(1)],
                [atual.ligada ? "Tirar ligadura" : "Ligar à próxima", () => trocar({ ...atual, ligada: !atual.ligada })],
              ].map(([r, f]) => (
                <Pressable key={r} onPress={f} style={e.chip} accessibilityRole="button">
                  <Text style={e.chipTexto}>{r}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <Opcoes rotulo="Duração" opcoes={DURACOES} valor={atual.dur.valor} aoMudar={(valor) => trocar({ ...atual, dur: { ...atual.dur, valor } })} />
          <View style={[e.linha, { marginTop: 8 }]}>
            {[
              [atual.dur.pontos ? "Tirar ponto" : "Pontuar", () => trocar({ ...atual, dur: { ...atual.dur, pontos: atual.dur.pontos ? 0 : 1 } })],
              [atual.t === "nota" ? "Virar pausa" : "Virar nota", alternarPausa],
              ["Duplicar", duplicar],
            ].map(([r, f]) => (
              <Pressable key={r} onPress={f} style={e.chip} accessibilityRole="button">
                <Text style={e.chipTexto}>{r}</Text>
              </Pressable>
            ))}
            <Pressable onPress={apagar} style={[e.chip, { borderColor: cores.errado }]} accessibilityRole="button">
              <Text style={[e.chipTexto, { color: cores.errado }]}>Apagar</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}
