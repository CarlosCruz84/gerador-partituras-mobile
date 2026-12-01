# Gerador de Partituras (mobile)

App Android/iOS (React Native + Expo SDK 58) que transforma **notas digitadas e cifras** em partituras **prontas para imprimir em A4**, no padrão do caderno de flauta doce:
título numerado, pauta em clave de Sol e o **texto das notas** abaixo (`SI SI DÓ4 RÉ4 RÉ4 DÓ4`).

Instrumentos: **flauta doce soprano**, **clarineta em Sib**, **saxofones soprano/alto/tenor/barítono** e **teclado** (pauta dupla).
Tudo roda no aparelho, **sem servidor e sem internet**.

## Stack e por quê

| Camada | Escolha | Motivo |
|---|---|---|
| App | React Native + Expo SDK 58 | mesmo fluxo de build dos outros apps (APK local), Android e iOS com um código só |
| Notação | **VexFlow 4** (fonte Bravura) dentro de um WebView | gravação profissional (vigas, acidentes, ritornelos, casas 1/2), roda **offline**, e o mesmo HTML vira a prévia, a impressão e o PDF |
| Impressão/PDF | `expo-print` | imprime pelo serviço do sistema e gera PDF A4 |
| Histórico | `expo-sqlite` | fica só no aparelho (privacidade) |
| Lógica musical | JavaScript puro em `src/nucleo` | testável em Node (`npm test`), sem dependência de React |

Entrada por foto (OMR) e por áudio ficaram de fora: exigiriam um servidor com modelos de IA pesados.

## Arquitetura

```mermaid
flowchart LR
  subgraph App[App Expo]
    T[Texto digitado / piano] --> P[parser.js]
    P --> M[(Partitura<br/>eventos em som real)]
    M --> E[transposicao.js<br/>tom, instrumento, oitava, avisos]
    E --> C[compassos.js<br/>barras, ligaduras, ritornelos]
    C --> PL[plano.js<br/>acidentes, claves, texto das notas, playback]
    PL -->|JSON| W[WebView: motor.js + VexFlow<br/>sistemas, paginação A4, WebAudio]
    W -->|HTML estático| PR[expo-print: Imprimir / PDF]
    M --> X[exportar.js: MusicXML / MIDI]
    M <--> H[(SQLite: histórico)]
  end
```

**Fluxo de telas**

```mermaid
flowchart TD
  I[Início: histórico + marcar músicas] -->|Nova partitura| D[Digitação: notas/cifras + piano + validação]
  D --> IN[Escolher instrumento]
  IN --> R[Revisão: prévia ao vivo, ouvir, editar notas,<br/>ajustes, transpor, modo iniciante, texto]
  R -->|Gerar partitura: salva| P[Impressão: A4, orientação, margens,<br/>Imprimir, PDF]
  I -->|abrir| R
  I -->|Adaptar| A[Escolher instrumento e notação<br/>escrita ou som de concerto]
  A --> R
  I -->|Imprimir caderno| P
  R --> X[Exportar MusicXML / MIDI]
```

## Estrutura de pastas

```
App.js                    navegação por etapas e botão voltar do Android
motor/motor.js            desenho no WebView (VexFlow): sistemas, paginação A4, impressão, playback
scripts/gerar-motor.js    embute VexFlow + motor em src/gerado/motorHtml.js (roda no npm install)
scripts/amostra.mjs       desenha os casos de teste no Chrome → amostra/*.pdf e *.png
src/nucleo/               lógica pura (sem React), testada em test/
  notas.js                alturas, nomes (DÓ4, SIb), armaduras, transposição com grafia
  duracoes.js             figuras ↔ ticks (semínima = 48)
  parser.js               texto → eventos; detecta notas/cifras e aponta erros com posição
  cifras.js               C, Dm, G7, F#m, Bb7M, C/E → notas do acorde
  modelo.js               modelo da partitura e opções padrão
  compassos.js            divisão em compassos, ligaduras na barra, ordem de execução
  instrumentos.js         módulos de instrumento (extensão, transposição, claves, timbre)
  adaptacao.js            cópia independente e normalização de partituras legadas
  transposicao.js         tom + instrumento + oitava, avisos, modo iniciante
  textoNotas.js           texto das notas no padrão do caderno
  plano.js                plano de desenho + notas do playback
  serializar.js           eventos → texto (edição nota a nota)
  exportar.js             MusicXML 4.0 e MIDI
  exemplos.js             as 6 músicas das fotos de referência
src/componentes/          botões, opções, piano virtual, editor de notas, Visualizador (WebView)
src/telas/                Inicio, Digitacao, Entrada, Adaptacao, Revisao, Impressao
src/servicos/             historico (SQLite), arquivos (print/PDF/compartilhar)
src/estado/partitura.js   texto ↔ eventos ↔ plano
test/nucleo.test.js       testes (node --test)
```

## Modelo de dados

```js
Partitura {
  id, numero, titulo, autor,
  instrumento: "flauta" | "clarineta" | "saxofone-soprano" | "saxofone-alto" |
               "saxofone-tenor" | "saxofone-baritono" | "teclado",
  adaptacao?: { versao, partituraOriginalId, instrumentoOriginal, instrumentoDestino,
                modoNotacao: "escrita" | "concerto", extensaoMaxima? },
  compasso: { num: 3, den: 4 },
  armadura: 0,               // quintas, em som real (-1 = FÁ maior, 2 = RÉ maior)
  andamento: 90,             // semínimas por minuto
  texto: "SI SI DÓ4 RÉ4 | ...",  // fonte da verdade no app (uma frase por linha)
  eventos: [Evento],         // lidos do texto
  opcoes: { duracaoPadrao, mostrarTexto, textoManual, ajustarExtensao, transporSemitons, maosManuais,
            simplificar, limiarLonga, repeticoesPorExtenso, frasesAutomaticas },
  criadaEm, atualizadaEm
}
Evento =
  | { t: "nota", altura: { passo: 0..6, alter: -2..2, oitava }, dur: { valor: 1|2|4|8|16|32, pontos }, ligada, cifra?, frase }
  | { t: "pausa", dur, cifra?, frase }
  | { t: "barra", tipo: "simples" | "dupla" | "repInicio" | "repFim" }
  | { t: "volta", n: 1 | 2 } | { t: "fimVolta" } | { t: "secao", titulo }
Instrumento { id, nome, transposicao: { passos, semitons }, extensao: { min, max } /* MIDI escrito */,
              claves, somOitava, programaMidi, acompanhamento }
```

Para incluir um instrumento novo, acrescente um objeto em `src/nucleo/instrumentos.js`.

## Sintaxe de digitação

| Escreva | Significa |
|---|---|
| `SOL LÁ SI DÓ4 RÉ4` | notas; sem sufixo = oitava do DÓ central; **4 = oitava de cima** (como no caderno); `SOL2` = oitava de baixo |
| `FÁ#` `SIb` | sustenido e bemol (bequadro é colocado sozinho na partitura) |
| `SOL/8` `DÓ4/2.` `MI/16` | duração: 1 semibreve, 2 mínima, 4 semínima, 8 colcheia, 16 semicolcheia; `.` ponto |
| `MI..` | nota longa (o dobro da duração padrão), como no caderno |
| `DÓ4/2~ DÓ4` | ligadura |
| `P` `P/8` `-` | pausa |
| `\|` `\|\|` `\|\|:` `:\|\|` | barra, barra dupla, ritornelo (as barras comuns são automáticas) |
| `[1] … :\|\| [2] … ]` | casas 1 e 2 |
| `[C] SOL MI` ou `C SOL MI` | cifra acima da nota |
| `C Am Dm:2 G7` | só cifras: cada uma vira 1 compasso de arpejo (`:2` = 2 tempos); no teclado, acordes na clave de Fá |
| `Especial:` | linha terminada em `:` = subtítulo de seção no texto |

Maiúsculas/minúsculas e acentos tanto faz (`do`, `DÓ`, `Dó`). Cada linha é uma frase (uma linha do texto impresso).

## Regras do texto impresso

- Nomes em maiúsculas, `#` e `b` (`SOL#`, `SIb`), sufixo de oitava (`DÓ4`).
- `..` nas notas a partir de uma mínima pontuada, exceto a última da linha (o limite é ajustável).
  O caderno de referência não é 100% consistente nisso; a aba **Texto** permite editar à mão.
- `||:` e `:||` nos ritornelos (ou repetições por extenso, opcional).
- Instrumentos transpositores usam a notação escrita por padrão; em uma adaptação é possível escolher som real de concerto.
- A adaptação salva uma cópia e mantém a partitura de origem intacta. Notas fora da extensão ficam destacadas e recebem sugestões manuais de oitava; não são alteradas automaticamente.
- No teclado adaptado, a melodia é dividida entre as mãos e a distribuição pode ser ajustada nota a nota. O MusicXML exportado inclui as duas pautas e o acompanhamento em acordes.

## Rodar e testar

```bash
npm install            # também gera src/gerado/motorHtml.js
npm test               # 20 testes da lógica e da adaptação musical
npm run lint
npm run amostra        # desenha os 6 casos de teste no Chrome → amostra/caderno-flauta.pdf
npm run amostra -- clarineta      # ou teclado
npx expo start         # Expo Go / emulador (WebView e impressão funcionam no Expo Go)
npm run apk:local      # APK release local (~6 min), como nos outros apps
```

Depois de editar `motor/motor.js`, rode `npm run gerar`.

## Atualizações OTA (EAS Update)

Esta cópia usa o projeto Expo `carloscruz84s-team/gerador-partituras` e identificadores próprios (`com.carloscruz84.geradorpartituras`), separados do app do João. Usuários precisam instalar o primeiro APK desta cópia; ele pode coexistir com o app original. Atualizações OTA não migram os dados locais entre os dois apps.

Gere e instale uma vez um APK desta cópia com `npm run apk` usando sua conta Expo. O perfil `apk` está vinculado ao canal `production`. Para publicar automaticamente uma atualização JavaScript/recursos após mudanças chegarem à branch `main`, crie um token Expo e cadastre-o como segredo `EXPO_TOKEN` em GitHub → Settings → Secrets and variables → Actions. O workflow publica no canal `production`. Não coloque tokens no código ou no chat.

Atualizações OTA não substituem alterações nativas nem dependências que mudem o código nativo. Nesses casos, gere e distribua um novo APK. O APK que já foi instalado antes da inclusão do `expo-updates` também precisa ser substituído uma vez por um novo APK compatível.

**No app:** Início → *Carregar as músicas de exemplo* → marque as músicas → *Imprimir caderno*.
O resultado deve ficar equivalente às fotos do caderno (Ode à Alegria, Asa Branca, Romeu e Julieta,
Brilha Brilha Estrelinha, O Ovo e Greensleeves).

## Roadmap

| Etapa | Situação |
|---|---|
| **1. MVP**: digitação (notas e cifras), piano virtual, flauta doce, revisão, playback, impressão/PDF no modelo, MusicXML/MIDI, histórico | pronto e testado (núcleo + desenho no Chrome) |
| **2. Instrumentos** | flauta, clarineta e quatro saxofones integrados; extensões de referência ainda precisam de revisão por músicos |
| **3. Teclado** | pauta dupla, divisão da melodia e edição de mãos na adaptação; manter testes de exportação e playback |
| **4. Adaptar partituras salvas** | cópia preservada, notação escrita/concerto, avisos de extensão e exportação MusicXML/MIDI |
| Fora do escopo | foto (OMR) e áudio: exigiriam servidor com modelos de IA pesados |
| Depois | quiálteras, anacruse automática, várias vozes, letra sob as notas, importar MusicXML, sincronizar o histórico |
