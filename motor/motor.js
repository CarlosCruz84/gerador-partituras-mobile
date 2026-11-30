/* Motor de desenho da partitura: roda dentro do WebView (e no navegador, nos testes).
 * Recebe o "plano" calculado pelo app (src/nucleo/plano.js), desenha com VexFlow 4,
 * distribui os compassos em sistemas, pagina em folhas A4 e toca o playback (WebAudio).
 *
 * Mensagens do app → motor:   window.receber({ tipo: "desenhar" | "html" | "tocar" | "parar", ... })
 * Mensagens do motor → app:   ReactNativeWebView.postMessage(JSON) com { tipo: "pronto" | "desenhado" | "html" | "fimPlayback" | "erro" }
 * Este arquivo é embutido no app por scripts/gerar-motor.js (não use import/export aqui).
 */
(function () {
  "use strict";
  var VF = Vex.Flow;
  var FONTE_TEXTO = "Helvetica, Arial, sans-serif";
  var MM = 96 / 25.4; // px por milímetro
  var ultimoDesenho = null;

  function enviar(msg) {
    var texto = JSON.stringify(msg);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(texto);
    else if (window.aoMensagemMotor) window.aoMensagemMotor(msg);
  }

  // ---------------------------------------------------------------- notas

  function criarNota(spec, clave, destacarFora) {
    var nota = new VF.StaveNote({
      keys: spec.keys,
      duration: spec.dur + (spec.pausa ? "r" : ""),
      dots: spec.pontos || 0,
      clef: clave,
      auto_stem: !spec.pausa,
      align_center: !!spec.compassoInteiro,
    });
    (spec.acidentes || []).forEach(function (ac, i) {
      if (ac) nota.addModifier(new VF.Accidental(ac), i);
    });
    if (spec.pontos) VF.Dot.buildAndAttach([nota], { all: true });
    if (spec.cifra) {
      var an = new VF.Annotation(spec.cifra);
      an.setFont(FONTE_TEXTO, 13, "bold");
      an.setVerticalJustification(VF.Annotation.VerticalJustify.TOP);
      nota.addModifier(an, 0);
    }
    if (spec.fora && destacarFora) nota.setStyle({ fillStyle: "#c62828", strokeStyle: "#c62828" });
    nota.__spec = spec;
    return nota;
  }

  /** Cria notas, vozes e vigas de um compasso (todas as pautas). */
  function montarCompasso(compasso, musica, destacarFora) {
    var partes = musica.compasso.split("/");
    var pautas = compasso.pautas.map(function (specs, p) {
      var clave = musica.claves[p];
      var vozesSpecs = Array.isArray(specs[0]) ? specs : [specs];
      var vozes = vozesSpecs.map(function (lista) {
        var notas = lista.map(function (s) { return criarNota(s, clave, destacarFora); });
        var voz = new VF.Voice({ num_beats: Number(partes[0]), beat_value: Number(partes[1]) });
        voz.setMode(VF.Voice.Mode.SOFT);
        voz.addTickables(notas);
        var vigas = VF.Beam.generateBeams(notas, { groups: VF.Beam.getDefaultBeamGroups(musica.compasso) });
        return { notas: notas, voz: voz, vigas: vigas };
      });
      return { vozes: vozes };
    });
    return pautas;
  }

  /** Largura mínima confortável de um compasso. */
  function larguraMinima(compasso, musica) {
    var pautas = montarCompasso(compasso, musica, false);
    var f = new VF.Formatter();
    var todasVozes = [];
    pautas.forEach(function (p) {
      f.joinVoices(p.vozes.map(function (v) { return v.voz; }));
      p.vozes.forEach(function (v) { todasVozes.push(v.voz); });
    });
    var min = f.preCalculateMinTotalWidth(todasVozes);
    var n = Math.max.apply(null, pautas.reduce(function (a, p) {
      return a.concat(p.vozes.map(function (v) { return v.notas.length; }));
    }, []));
    return Math.max(48, min * 1.08 + 5 * n + 14) + (compasso.barraInicio === "repInicio" ? 18 : 0) + (compasso.barraFim === "repFim" ? 12 : 0);
  }

  function larguraCabecalho(musica, comCompasso) {
    var s = new VF.Stave(0, 0, 500);
    s.addClef(musica.claves[0]).addKeySignature(musica.armadura);
    if (comCompasso) s.addTimeSignature(musica.compasso);
    s.format();
    return s.getNoteStartX() - s.getX() + 6;
  }

  /** Distribui os compassos em sistemas (linhas), preenchendo a largura. */
  function quebrarEmSistemas(musica, largura) {
    var mins = musica.compassos.map(function (c) { return larguraMinima(c, musica); });
    var sistemas = [];
    var atual = null;
    musica.compassos.forEach(function (c, i) {
      var cab = larguraCabecalho(musica, sistemas.length === 0 && !atual);
      if (!atual) atual = { inicio: i, fim: i, cabecalho: cab, soma: 0, larguras: [] };
      if (atual.larguras.length && atual.cabecalho + atual.soma + mins[i] > largura) {
        sistemas.push(atual);
        atual = { inicio: i, fim: i, cabecalho: larguraCabecalho(musica, false), soma: 0, larguras: [] };
      }
      atual.larguras.push(mins[i]);
      atual.soma += mins[i];
      atual.fim = i;
    });
    if (atual) sistemas.push(atual);
    sistemas.forEach(function (s, k) {
      var sobra = largura - s.cabecalho - s.soma;
      var ultimo = k === sistemas.length - 1;
      // A última linha só estica se já estiver razoavelmente cheia (como no modelo).
      var fator = ultimo && s.soma + s.cabecalho < largura * 0.55 ? 0 : sobra / s.soma;
      s.larguras = s.larguras.map(function (w) { return w * (1 + fator); });
    });
    return sistemas;
  }

  var BARRA_FIM = { simples: "SINGLE", dupla: "DOUBLE", repFim: "REPEAT_END", final: "END" };
  var CONECTOR_FIM = { simples: "singleRight", dupla: "thinDouble", repFim: "boldDoubleRight", final: "boldDoubleRight" };

  /** Desenha um sistema num <div> e devolve o elemento. */
  function desenharSistema(musica, sistema, indice, larguraLogica, escala, estado, destacarFora) {
    var div = document.createElement("div");
    div.className = "sistema";
    var duas = musica.claves.length > 1;
    var altura = duas ? 300 : 190;
    var renderer = new VF.Renderer(div, VF.Renderer.Backends.SVG);
    renderer.resize(larguraLogica, altura);
    var ctx = renderer.getContext();
    var yTopo = 70;
    var x = duas ? 16 : 0;
    var conectores = [];

    for (var i = sistema.inicio; i <= sistema.fim; i++) {
      var c = musica.compassos[i];
      var primeiro = i === sistema.inicio;
      var largura = sistema.larguras[i - sistema.inicio] + (primeiro ? sistema.cabecalho : 0);
      var pautas = montarCompasso(c, musica, destacarFora);
      var staves = musica.claves.map(function (clave, p) {
        var st = new VF.Stave(x, yTopo + p * 110, largura);
        if (primeiro) {
          st.addClef(clave).addKeySignature(musica.armadura);
          if (indice === 0) st.addTimeSignature(musica.compasso);
          if (indice > 0 && p === 0) st.setMeasure(c.numero);
        }
        if (c.barraInicio === "repInicio") st.setBegBarType(VF.Barline.type.REPEAT_BEGIN);
        st.setEndBarType(VF.Barline.type[BARRA_FIM[c.barraFim] || "SINGLE"]);
        if (p === 0 && c.volta) {
          var tipo = c.volta.inicio && c.volta.fim ? "BEGIN_END" : c.volta.inicio ? "BEGIN" : c.volta.fim ? "END" : "MID";
          st.setVoltaType(VF.Volta.type[tipo], c.volta.inicio ? c.volta.n + "." : "", -8);
        }
        st.setContext(ctx).draw();
        return st;
      });

      var f = new VF.Formatter();
      var todasVozes = [];
      pautas.forEach(function (p) {
        f.joinVoices(p.vozes.map(function (v) { return v.voz; }));
        p.vozes.forEach(function (v) { todasVozes.push(v.voz); });
      });
      var larguraNotas = staves[0].getNoteEndX() - staves[0].getNoteStartX() - 14;
      f.format(todasVozes, larguraNotas);
      pautas.forEach(function (p, k) {
        p.vozes.forEach(function (v) {
          v.voz.draw(ctx, staves[k]);
          v.vigas.forEach(function (b) { b.setContext(ctx).draw(); });
        });
      });

      // Ligaduras (inclusive as que atravessam a quebra de linha).
      pautas.forEach(function (p, pautaIndex) {
        var vozMelodia = p.vozes[0];
        vozMelodia.notas.forEach(function (n) {
          var spec = n.__spec;
          if (spec.pausa) return;
          var pendente = estado.tiePendente[pautaIndex];
          if (spec.ligaAnt) {
            if (pendente && pendente.sistema === indice) {
              new VF.StaveTie({ first_note: pendente.nota, last_note: n, first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
            } else {
              new VF.StaveTie({ first_note: null, last_note: n, first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
            }
          }
          estado.tiePendente[pautaIndex] = spec.ligaProx ? { nota: n, sistema: indice } : null;
        });
      });

      if (duas) {
        if (primeiro) {
          conectores.push([staves[0], staves[1], "brace"], [staves[0], staves[1], "singleLeft"]);
        }
        conectores.push([staves[0], staves[1], CONECTOR_FIM[c.barraFim] || "singleRight"]);
      }
      x += largura;
    }
    conectores.forEach(function (cn) {
      var con = new VF.StaveConnector(cn[0], cn[1]);
      con.setType(cn[2]);
      con.setContext(ctx).draw();
    });
    pautas.forEach(function (p, pautaIndex) {
      var pendente = estado.tiePendente[pautaIndex];
      if (pendente) new VF.StaveTie({ first_note: pendente.nota, last_note: null, first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
    });
    return div;
  }

  /** Recorta o SVG ao conteúdo desenhado e aplica a escala. */
  function ajustarSvg(div, larguraLogica, escala) {
    var svg = div.querySelector("svg");
    var bb = svg.getBBox();
    var y0 = Math.floor(bb.y) - 4;
    var h = Math.ceil(bb.height) + 8;
    svg.setAttribute("viewBox", "0 " + y0 + " " + larguraLogica + " " + h);
    svg.setAttribute("width", String(larguraLogica * escala));
    svg.setAttribute("height", String(h * escala));
    svg.removeAttribute("style");
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /** Monta os blocos (título+1º sistema, demais sistemas, texto) de uma música. */
  function blocosDaMusica(musica, opcoes, medidor) {
    var larguraLogica = opcoes.larguraConteudo / opcoes.escala;
    var sistemas = quebrarEmSistemas(musica, larguraLogica - 2 - (musica.claves.length > 1 ? 16 : 0));
    var estado = { tiePendente: [] };
    var blocos = [];
    sistemas.forEach(function (s, k) {
      var bloco = document.createElement("div");
      bloco.className = "bloco";
      if (k === 0) {
        var t = document.createElement("div");
        t.className = "titulo";
        t.innerHTML = esc((musica.numero != null && musica.numero !== "" ? musica.numero + ". " : "") + musica.titulo) +
          (musica.autor ? " (" + esc(musica.autor) + ")" : "");
        bloco.appendChild(t);
      }
      var div = desenharSistema(musica, s, k, larguraLogica, opcoes.escala, estado, opcoes.destacarFora);
      bloco.appendChild(div);
      medidor.appendChild(bloco);
      ajustarSvg(div, larguraLogica, opcoes.escala);
      blocos.push({ el: bloco, inicioMusica: k === 0 });
    });
    if (musica.texto && musica.texto.length) {
      var texto = document.createElement("div");
      texto.className = "bloco texto-notas";
      musica.texto.forEach(function (l) {
        var p = document.createElement("div");
        p.className = l.tipo === "secao" ? "secao" : "linha";
        p.textContent = l.texto;
        texto.appendChild(p);
      });
      medidor.appendChild(texto);
      blocos.push({ el: texto, inicioMusica: false });
    }
    blocos.forEach(function (b) { b.altura = b.el.getBoundingClientRect().height; });
    return blocos;
  }

  function css(opcoes) {
    return (
      "*{box-sizing:border-box}" +
      "body{margin:0;background:" + (opcoes.impressao ? "#fff" : "#d9dce1") + ";font-family:" + FONTE_TEXTO + ";color:#000}" +
      ".pagina{position:relative;background:#fff;overflow:hidden;width:" + opcoes.largura + "px;height:" + opcoes.altura + "px;" +
      "padding:" + opcoes.margem.sup + "px " + opcoes.margem.dir + "px " + opcoes.margem.inf + "px " + opcoes.margem.esq + "px;" +
      (opcoes.impressao ? "page-break-after:always;break-after:page;" : "margin:16px auto;box-shadow:0 1px 6px rgba(0,0,0,.25);") + "}" +
      ".pagina:last-child{page-break-after:auto;break-after:auto}" +
      ".musica{margin-top:34px}.musica.primeira{margin-top:0}" +
      ".titulo{text-align:center;font-size:" + Math.round(15 * opcoes.escalaTexto) + "px;margin:0 0 2px}" +
      ".sistema svg{display:block;margin:0 auto}" +
      ".texto-notas{text-align:center;text-transform:none;font-size:" + Math.round(12.5 * opcoes.escalaTexto) + "px;line-height:2.05;margin-top:10px}" +
      ".texto-notas .secao{font-weight:bold;margin-top:4px}" +
      ".numero-pagina{position:absolute;right:" + Math.max(18, opcoes.margem.dir * 0.6) + "px;bottom:" + Math.max(14, opcoes.margem.inf * 0.45) + "px;font-size:12px}"
    );
  }

  /**
   * Desenha as músicas paginadas.
   * dados = { musicas: [plano], pagina: { formato: "A4", orientacao: "retrato"|"paisagem", margensMm: {sup,dir,inf,esq} },
   *           escala, destacarFora, primeiraPagina, mostrarNumeroPagina }
   */
  function desenhar(dados) {
    var retrato = (dados.pagina && dados.pagina.orientacao) !== "paisagem";
    var a4 = { l: 210 * MM, a: 297 * MM };
    var m = (dados.pagina && dados.pagina.margensMm) || { sup: 18, dir: 16, inf: 18, esq: 16 };
    var opcoes = {
      largura: Math.floor(retrato ? a4.l : a4.a),
      altura: Math.floor(retrato ? a4.a : a4.l),
      margem: { sup: m.sup * MM, dir: m.dir * MM, inf: m.inf * MM, esq: m.esq * MM },
      escala: dados.escala || 0.7,
      escalaTexto: dados.escalaTexto || 1,
      destacarFora: !!dados.destacarFora,
      impressao: false,
    };
    opcoes.larguraConteudo = opcoes.largura - opcoes.margem.esq - opcoes.margem.dir;
    var alturaUtil = opcoes.altura - opcoes.margem.sup - opcoes.margem.inf - 24;

    document.getElementById("estilo").textContent = css(opcoes);
    var raiz = document.getElementById("paginas");
    raiz.innerHTML = "";
    var medidor = document.createElement("div");
    medidor.style.cssText = "position:absolute;left:-10000px;top:0;width:" + opcoes.larguraConteudo + "px";
    document.body.appendChild(medidor);

    var musicas = dados.musicas.map(function (musica) {
      return blocosDaMusica(musica, opcoes, medidor);
    });

    // Paginação: o título nunca fica sozinho no fim da página.
    var paginas = [];
    var pagina = null;
    var usado = 0;
    var ESPACO = 34;
    function novaPagina() {
      pagina = document.createElement("div");
      pagina.className = "pagina";
      var conteudo = document.createElement("div");
      conteudo.className = "conteudo";
      pagina.appendChild(conteudo);
      paginas.push(pagina);
      usado = 0;
    }
    musicas.forEach(function (blocos) {
      var grupo = null;
      // Se a música inteira cabe numa página, não a divide: começa na próxima.
      var total = blocos.reduce(function (s, b) { return s + b.altura; }, 0);
      if (pagina && usado > 0 && usado + ESPACO + total > alturaUtil && total <= alturaUtil) novaPagina();
      blocos.forEach(function (b, k) {
        var abreMusica = k === 0;
        var extra = abreMusica && usado > 0 ? ESPACO : 0;
        if (!pagina || usado + extra + b.altura > alturaUtil) {
          if (pagina && usado > 0) novaPagina();
          else if (!pagina) novaPagina();
          extra = 0;
          grupo = null;
        }
        if (!grupo) {
          grupo = document.createElement("div");
          grupo.className = "musica" + (usado === 0 ? " primeira" : "");
          pagina.firstChild.appendChild(grupo);
        }
        grupo.appendChild(b.el);
        usado += extra + b.altura;
      });
    });
    document.body.removeChild(medidor);

    var primeira = dados.primeiraPagina || 1;
    paginas.forEach(function (p, k) {
      if (dados.mostrarNumeroPagina !== false) {
        var n = document.createElement("div");
        n.className = "numero-pagina";
        n.textContent = String(primeira + k);
        p.appendChild(n);
      }
      raiz.appendChild(p);
    });
    ultimoDesenho = { opcoes: opcoes };
    enviar({ tipo: "desenhado", paginas: paginas.length });
  }

  /** HTML estático (sem scripts) das páginas, para imprimir ou gerar PDF. */
  function htmlImpressao() {
    var opcoes = Object.assign({}, ultimoDesenho.opcoes, { impressao: true });
    var tamanho = opcoes.largura > opcoes.altura ? "A4 landscape" : "A4 portrait";
    return (
      '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Partituras</title><style>' +
      "@page{size:" + tamanho + ";margin:0}" + css(opcoes) +
      "</style></head><body>" + document.getElementById("paginas").innerHTML + "</body></html>"
    );
  }

  // ---------------------------------------------------------------- playback

  var audio = null;
  var temporizador = null;

  function frequencia(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function tocar(playback) {
    parar();
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return enviar({ tipo: "erro", mensagem: "Este aparelho não toca áudio pelo navegador interno." });
    audio = new AC();
    if (audio.resume) audio.resume();
    var t0 = audio.currentTime + 0.15;
    var timbre = playback.programa === 74 ? "sine" : playback.programa === 71 ? "square" : "triangle";
    var mestre = audio.createGain();
    mestre.gain.value = 0.22;
    var filtro = audio.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = timbre === "square" ? 1800 : 5000;
    mestre.connect(filtro);
    filtro.connect(audio.destination);
    playback.notas.forEach(function (n) {
      var osc = audio.createOscillator();
      var g = audio.createGain();
      osc.type = timbre;
      osc.frequency.value = frequencia(n.midi);
      var ini = t0 + n.inicio;
      var fim = ini + Math.max(0.05, n.dur * 0.95);
      var vol = n.voz === 1 ? 0.35 : 0.8;
      g.gain.setValueAtTime(0, ini);
      g.gain.linearRampToValueAtTime(vol, ini + 0.02);
      if (playback.programa === 0) g.gain.exponentialRampToValueAtTime(vol * 0.3, Math.max(ini + 0.05, fim - 0.02));
      else g.gain.setValueAtTime(vol * 0.85, Math.max(ini + 0.03, fim - 0.04));
      g.gain.linearRampToValueAtTime(0, fim);
      osc.connect(g);
      g.connect(mestre);
      osc.start(ini);
      osc.stop(fim + 0.05);
    });
    temporizador = setTimeout(function () {
      parar();
      enviar({ tipo: "fimPlayback" });
    }, (playback.duracao + 0.6) * 1000);
  }

  function parar() {
    if (temporizador) clearTimeout(temporizador);
    temporizador = null;
    if (audio) {
      try { audio.close(); } catch (e) { /* já fechado */ }
    }
    audio = null;
  }

  // ---------------------------------------------------------------- mensagens

  window.receber = function (msg) {
    try {
      if (msg.tipo === "desenhar") desenhar(msg.dados);
      else if (msg.tipo === "html") enviar({ tipo: "html", html: htmlImpressao(), pedido: msg.pedido });
      else if (msg.tipo === "tocar") tocar(msg.playback);
      else if (msg.tipo === "parar") parar();
    } catch (e) {
      enviar({ tipo: "erro", mensagem: String((e && e.message) || e) });
    }
  };
  window.Motor = { desenhar: desenhar, htmlImpressao: htmlImpressao, tocar: tocar, parar: parar };
  enviar({ tipo: "pronto" });
})();
