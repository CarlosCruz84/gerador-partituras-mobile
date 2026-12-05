const C = {
  ink: "#1d2129",
  soft: "#5b6270",
  line: "#d9dde3",
  blue: "#2f5bd3",
  green: "#1f7a3f",
  red: "#b3261e",
  amber: "#8a5a00",
  white: "#ffffff",
};

function text(u, value, x, y, size = 25, color = C.ink, weight = "400") {
  u.text(value, x, y, { size, color, weight });
}

function button(u, label, x, y, w, cue, variant = "primary") {
  u.button(label, x, y, w, 52, {
    variant,
    press: cue ? u.press(`#${cue}`) : undefined,
  });
}

function chip(u, label, x, y, selected = false) {
  u.chip(label, x, y, { selected, size: 24 });
}

function screen(s, page, heading, description, draw) {
  const u = s.ui;
  u.backdrop();
  u.floaters({ alpha: 0.08, tint: "white" });
  u.panel(76, 62, 660, 950, {
    at: 0.15,
    fill: C.white,
    border: C.line,
    lift: 1,
  }, (x, y, w, h) => {
    text(u, "Gerador de Partituras", x + 34, y + 56, 31, C.ink, "700");
    text(u, page, x + 34, y + 105, 23, C.soft, "600");
    draw(u, x, y, w, h);
  });
  u.pill("DEMONSTRAÇÃO DO APLICATIVO", 880, 113, "blue", { size: 24 });
  u.text(heading, 880, 206, { size: 60, color: C.ink, weight: "700", maxW: 900 });
  u.para(description, 880, 292, 860, { size: 31, color: C.soft });
}

function score(s, instrument, x, y, w, crop, at = 0.3) {
  s.image(`assets/partitura-${instrument}.png`, {
    x,
    y,
    w,
    crop,
    frame: "none",
    shadow: false,
    overlap: true,
    at,
  });
}

export default {
  abertura(s) {
    screen(s, "Início", "Partituras prontas para tocar", "Digite notas ou cifras e transforme suas ideias em uma partitura organizada para estudo, aula e ensaio.", (u, x, y) => {
      text(u, "Digite notas ou cifras e o app monta a partitura para imprimir.", x + 34, y + 160, 23, C.soft);
      button(u, "+ Nova partitura", x + 34, y + 235, 570, "benefit");
      text(u, "Prévia musical", x + 34, y + 330, 23, C.soft, "600");
    });
    score(s, "flauta", 118, 475, 575, [10, 0, 800, 540]);
  },

  inicio(s) {
    screen(s, "Minhas partituras", "Tudo começa no histórico", "Abra uma música, selecione várias para um caderno, adapte para outro instrumento ou crie uma nova.", (u, x, y) => {
      button(u, "+ Nova partitura", x + 34, y + 154, 570, "new");
      text(u, "Histórico local", x + 34, y + 242, 25, C.ink, "700");
      u.checkbox(x + 36, y + 282, 1);
      text(u, "1. Ode à Alegria", x + 80, y + 301, 25, C.ink, "600");
      text(u, "Flauta doce · 4/4", x + 80, y + 332, 20, C.soft);
      u.checkbox(x + 36, y + 365, 1);
      text(u, "2. Asa Branca", x + 80, y + 384, 25, C.ink, "600");
      text(u, "Flauta doce · 4/4", x + 80, y + 415, 20, C.soft);
      text(u, "Abrir    Adaptar    Excluir", x + 80, y + 463, 20, C.blue, "600");
      button(u, "Imprimir caderno (2)", x + 34, y + 530, 570, "examples", "secondary");
      text(u, "Carregar as músicas de exemplo", x + 34, y + 628, 22, C.blue, "600");
    });
  },

  digitacao(s) {
    screen(s, "Nova partitura", "Escreva do seu jeito", "Notas, acidentes, oitavas, ritmos, cifras e validação aparecem na mesma tela.", (u, x, y) => {
      u.input(x + 32, y + 152, 568, 58, { label: "Título", value: "Minha melodia" });
      text(u, "Compasso", x + 34, y + 235, 24, C.soft, "600");
      chip(u, "2/4", x + 34, y + 282);
      chip(u, "3/4", x + 112, y + 282);
      chip(u, "4/4", x + 190, y + 282, true);
      text(u, "Notas ou cifras", x + 34, y + 360, 24, C.soft, "600");
      u.textarea(x + 32, y + 370, 568, 186, {
        value: u.typed("DÓ RÉ MI FÁ# SIb DÓ4 SOL/8 MI..", "#notes", 24, { gain: 0.2 }),
        focus: 1,
      });
      text(u, "DÓ4/2~DÓ4     C   Am   G7", x + 34, y + 586, 23, C.ink, "600");
      u.pill('Duração inválida: use /1, /2, /4...', x + 34, y + 637, "red", { size: 24 });
      button(u, "Continuar", x + 34, y + 715, 568, "error");
    });
    s.ui.cursor([
      { at: 0.5, x: 790, y: 680 },
      { at: "#notes", x: 410, y: 490 },
      { at: "#error", click: true, x: 410, y: 796 },
    ]);
  },

  piano(s) {
    screen(s, "Nova partitura", "Monte a melodia no piano", "Toque uma tecla para inserir a nota na posição do cursor. Duração, pausas, ligaduras e edição ficam ao alcance.", (u, x, y) => {
      text(u, "Duração", x + 34, y + 165, 24, C.soft, "600");
      chip(u, "♩", x + 34, y + 205, true);
      chip(u, "♪", x + 106, y + 205);
      chip(u, "𝅗𝅥", x + 178, y + 205);
      text(u, "Notas selecionadas", x + 34, y + 290, 24, C.soft, "600");
      text(u, "DÓ4   MI4   SOL4", x + 34, y + 328, 28, C.ink, "700");
      text(u, "Pausa    Ponto    Ligadura", x + 34, y + 627, 23, C.blue, "600");
      text(u, "Barra    Nova linha    Apagar", x + 34, y + 670, 23, C.blue, "600");
    });
    s.draw({
      x: 133,
      y: 390,
      at: 0.4,
      box: { x: 280, y: 70, w: 560, h: 150 },
    }, (ctx) => {
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#777777";
      ctx.lineWidth = 2;
      const keyW = 72;
      for (let i = 0; i < 7; i++) {
        ctx.fillRect(i * keyW, 0, keyW, 145);
        ctx.strokeRect(i * keyW, 0, keyW, 145);
      }
      ctx.fillStyle = C.ink;
      ctx.font = "bold 19px Arial";
      ["DÓ", "RÉ", "MI", "FÁ", "SOL", "LÁ", "SI"].forEach((n, i) => ctx.fillText(n, i * keyW + 20, 128));
      ctx.fillStyle = "#202126";
      [52, 124, 268, 340, 412].forEach((px) => ctx.fillRect(px, 0, 42, 84));
      ctx.restore();
    });
  },

  instrumentos(s) {
    screen(s, "Instrumento", "Uma partitura para cada instrumento", "As transposições seguem a afinação escolhida. O teclado usa pauta dupla.", (u, x, y) => {
      const nomes = [
        "Flauta doce soprano (germânica)",
        "Clarineta em Si bemol",
        "Saxofone soprano em Si bemol",
        "Saxofone alto em Mi bemol",
        "Saxofone tenor em Si bemol",
        "Saxofone barítono em Mi bemol",
        "Teclado · pauta dupla",
      ];
      nomes.forEach((nome, i) => {
        const yy = y + 160 + i * 93;
        u.card(x + 28, yy, 575, 72, { fill: C.white, border: C.line });
        text(u, nome, x + 48, yy + 45, 23, i === 0 ? C.blue : C.ink, i === 0 ? "700" : "500");
      });
    });
  },

  revisao(s) {
    screen(s, "Revisão", "Confira e edite nota a nota", "A prévia acompanha as mudanças. Ajuste alturas, duração e ligaduras; notas fora da extensão recebem avisos.", (u, x, y) => {
      text(u, "Ode à Alegria", x + 34, y + 160, 27, C.ink, "700");
      text(u, "▶ Ouvir", x + 34, y + 712, 24, C.blue, "700");
      chip(u, "Notas", x + 34, y + 748, true);
      chip(u, "Ajustes", x + 133, y + 748);
      chip(u, "Texto", x + 248, y + 748);
      text(u, "SI   SI   DÓ4   RÉ4", x + 34, y + 810, 25, C.ink, "600");
      text(u, "½ tom   Oitava   Duração   Ligadura", x + 34, y + 846, 19, C.blue, "600");
      u.pill("Nota fora da extensão", x + 34, y + 889, "red", { size: 24 });
    });
    score(s, "flauta", 140, 275, 530, [10, 0, 800, 560]);
  },

  ajustes(s) {
    screen(s, "Revisão · Ajustes", "Ajuste a leitura", "Transponha a tonalidade, escolha recursos para iniciantes e personalize o texto que acompanha a partitura.", (u, x, y) => {
      text(u, "Transpor tom: +0 semitons", x + 34, y + 164, 24, C.ink, "600");
      chip(u, "− ½ tom", x + 34, y + 196);
      chip(u, "+ ½ tom", x + 160, y + 196);
      chip(u, "Original", x + 286, y + 196);
      u.toggle(x + 38, y + 316, 1);
      text(u, "Modo iniciante", x + 104, y + 338, 24, C.ink, "600");
      u.toggle(x + 38, y + 421, 1);
      text(u, "Mostrar texto das notas", x + 104, y + 443, 23, C.ink, "600");
      text(u, "Texto impresso editável", x + 34, y + 535, 22, C.soft, "600");
      u.textarea(x + 32, y + 560, 568, 150, {
        value: "SI SI DÓ4 RÉ4 RÉ4 DÓ4",
      });
    });
  },

  renderizacao(s) {
    screen(s, "Prévia da partitura", "Notação desenhada no aparelho", "VexFlow organiza pautas e símbolos musicais, prontos para revisão e impressão.", (u, x, y) => {
      text(u, "1. Ode à Alegria", x + 34, y + 165, 26, C.ink, "700");
      text(u, "4/4   ·   Dó maior", x + 34, y + 206, 21, C.soft);
      text(u, "Exemplo real gerado pelo motor do app", x + 34, y + 785, 20, C.soft);
    });
    score(s, "flauta", 118, 275, 575, [10, 0, 800, 700]);
  },

  playback(s) {
    screen(s, "Revisão", "Ouça antes de imprimir", "O playback sintetizado ajuda a conferir a melodia com a prévia ainda na tela.", (u, x, y) => {
      text(u, "Ode à Alegria", x + 34, y + 166, 28, C.ink, "700");
      text(u, "Prévia da música", x + 34, y + 207, 21, C.soft);
      button(u, "▶ Ouvir", x + 34, y + 498, 265, "listen");
      button(u, "■ Parar", x + 319, y + 498, 265, "stop", "secondary");
      u.progress(x + 34, y + 586, 550, 0.58);
      text(u, "Ajuste a partitura antes de gerar.", x + 34, y + 644, 22, C.soft);
    });
    score(s, "flauta", 138, 275, 535, [10, 0, 800, 560]);
    s.ui.cursor([
      { at: 0.5, x: 810, y: 680 },
      { at: "#listen", x: 365, y: 615, click: true },
    ]);
  },

  adaptacao(s) {
    screen(s, "Adaptar instrumento", "A mesma música, outro instrumento", "A adaptação cria uma cópia e preserva a partitura original. Escolha a notação e revise avisos de extensão.", (u, x, y) => {
      text(u, "Instrumento original", x + 34, y + 146, 24, C.soft, "600");
      text(u, "Flauta doce soprano", x + 34, y + 179, 26, C.ink, "600");
      u.select(x + 32, y + 260, 568, 58, {
        label: "Instrumento de destino",
        value: "Clarineta em Si bemol",
        options: [
          "Clarineta em Si bemol",
          "Saxofone soprano em Si bemol",
          "Saxofone alto em Mi bemol",
          "Saxofone tenor em Si bemol",
          "Saxofone barítono em Mi bemol",
          "Teclado",
        ],
      });
      text(u, "Notação", x + 34, y + 370, 24, C.soft, "600");
      chip(u, "Escrita", x + 34, y + 394, true);
      chip(u, "Som de concerto", x + 150, y + 394);
      u.pill("Notas fora da extensão serão sinalizadas", x + 34, y + 488, "yellow", { size: 24 });
      u.pill("Ajuste manual de oitava", x + 34, y + 550, "red", { size: 24 });
      button(u, "Continuar para revisão", x + 34, y + 657, 568, "destination");
    });
  },

  teclado(s) {
    screen(s, "Revisão · Teclado", "Duas pautas, mãos ajustáveis", "A melodia pode ser distribuída entre as mãos. Cifras acrescentam acompanhamento na clave de Fá.", (u, x, y) => {
      text(u, "Adaptação para teclado", x + 34, y + 160, 25, C.ink, "700");
      text(u, "Mão direita   Automático   Mão esquerda", x + 34, y + 650, 24, C.blue, "600");
      text(u, "Melodia na clave de Sol, acordes na clave de Fá", x + 34, y + 695, 24, C.soft);
    });
    score(s, "teclado", 115, 270, 580, [10, 0, 800, 350]);
  },

  impressao(s) {
    screen(s, "Imprimir", "Prepare o caderno em A4", "Confira a paginação e escolha orientação, margens e tamanho da pauta antes de imprimir ou gerar PDF.", (u, x, y) => {
      text(u, "2 músicas · 1 página A4", x + 34, y + 155, 23, C.soft);
      u.select(x + 32, y + 208, 568, 58, { label: "Orientação", value: "Retrato", options: ["Retrato", "Paisagem"] });
      u.select(x + 32, y + 298, 568, 58, { label: "Margens", value: "Normais", options: ["Estreitas", "Normais", "Largas"] });
      text(u, "Tamanho da pauta", x + 34, y + 403, 24, C.soft, "600");
      chip(u, "Pequena", x + 34, y + 428);
      chip(u, "Média", x + 158, y + 428, true);
      chip(u, "Grande", x + 264, y + 428);
      text(u, "Prévia A4", x + 34, y + 510, 23, C.ink, "700");
      button(u, "Imprimir", x + 34, y + 820, 265, "print");
      button(u, "Exportar PDF", x + 319, y + 820, 265, "pdf", "secondary");
    });
    score(s, "flauta", 200, 585, 390, [10, 0, 800, 540]);
    s.ui.cursor([
      { at: 0.5, x: 820, y: 680 },
      { at: "#pdf", x: 500, y: 748, click: true },
    ]);
  },

  exportacao(s) {
    screen(s, "Revisão", "Leve sua música para outros programas", "MusicXML serve para editar a notação em outros softwares. MIDI leva as notas para ferramentas de produção musical.", (u, x, y) => {
      text(u, "Exportar esta música", x + 34, y + 175, 27, C.ink, "700");
      button(u, "MusicXML", x + 34, y + 252, 265, "formats");
      button(u, "MIDI", x + 319, y + 252, 265, "share", "secondary");
      u.pill("Compartilhamento do sistema", x + 34, y + 350, "green", { size: 24 });
      text(u, "Arquivos gerados localmente", x + 34, y + 417, 23, C.soft);
    });
  },

  offline(s) {
    screen(s, "Minhas partituras", "Suas músicas ficam no aparelho", "O histórico usa SQLite local. Digitação, planejamento e desenho não precisam de servidor nem de nuvem.", (u, x, y) => {
      text(u, "Banco de dados local", x + 34, y + 170, 26, C.ink, "700");
      u.pill("SQLite · neste aparelho", x + 34, y + 218, "green", { size: 24 });
      text(u, "Criar  →  revisar  →  ouvir", x + 34, y + 321, 23, C.soft, "600");
      text(u, "A rede pode ser usada para receber atualizações do aplicativo.", x + 34, y + 432, 22, C.soft);
      button(u, "Histórico local", x + 34, y + 547, 568, "local", "secondary");
    });
  },

  arquitetura(s) {
    const u = s.ui;
    u.backdrop();
    u.floaters({ alpha: 0.07, tint: "white" });
    u.pill("EM MENOS DE 20 SEGUNDOS", 120, 110, "blue", { size: 24 });
    u.text("Do texto à partitura", 120, 205, { size: 62, color: C.ink, weight: "700" });
    const steps = [
      ["Texto ou piano", "entrada"],
      ["Parser", "eventos"],
      ["Transposição", "compassos"],
      ["Plano musical", "VexFlow"],
      ["PDF / impressão", "MusicXML / MIDI"],
    ];
    steps.forEach(([top, bottom], i) => {
      const x = 120 + i * 350;
      u.panel(x, 355, 300, 235, { at: 0.25 + i * 0.15, fill: C.white, border: C.line, lift: 1 }, (px, py) => {
        text(u, top, px + 24, py + 88, 27, C.ink, "700");
        text(u, bottom, px + 24, py + 143, 23, C.blue, "600");
      });
      if (i < steps.length - 1) {
        u.text("→", x + 310, 480, { size: 44, color: C.blue, weight: "700" });
      }
    });
    u.para("O processamento musical e o histórico ficam no dispositivo.", 120, 704, 1500, { size: 30, color: C.soft });
  },

  encerramento(s) {
    screen(s, "Gerador de Partituras", "Da ideia à partitura impressa", "Uma solução completa para criar, adaptar, visualizar, ouvir e imprimir partituras diretamente do celular.", (u, x, y) => {
      text(u, "Criar   Adaptar   Ouvir   Imprimir", x + 34, y + 220, 25, C.blue, "700");
      button(u, "Nova partitura", x + 34, y + 320, 568, "closing");
    });
    score(s, "flauta", 118, 520, 575, [10, 0, 800, 500]);
    s.ui.pill("Android · iOS · Offline", 880, 650, "green", { size: 24 });
    [
      ["Digitação", "Notas e cifras"],
      ["Revisão", "Prévia e som"],
      ["Teclado", "Duas pautas"],
      ["Impressão", "A4 e PDF"],
    ].forEach(([title, detail], i) => {
      const x = 875 + i * 235;
      s.ui.panel(x, 735, 210, 230, {
        at: 0.3 + i * 0.45,
        fill: C.white,
        border: C.line,
        lift: 1,
      }, (px, py) => {
        text(s.ui, title, px + 18, py + 80, 24, C.ink, "700");
        text(s.ui, detail, px + 18, py + 128, 24, C.soft);
      });
    });
  },
};
