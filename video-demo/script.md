# Gerador de Partituras

## abertura
Transcrever notas toma tempo. [#problem] O app transforma notas e cifras em partituras revisáveis e imprimíveis. [#benefit]

## inicio
Na tela inicial, abra o histórico e marque músicas para o caderno. [#history] Adaptar e Nova partitura [#new] iniciam fluxos; lista vazia: Carregar exemplos traz seis músicas e cifras. [#examples]

## digitacao
Informe título, compasso, tonalidade e andamento. [#fields] Digite notas: dó, ré e mi. [#notes] [pause 0.35] Use sustenido em Fá e bemol em Si. [#acc] O quatro marca oitava alta. [#octave] {SOL/8|sol barra oito} é colcheia; {MI..|figura longa} dobra a duração; {DÓ4/2~DÓ4|ligadura de dó com duração de dois tempos até o próximo dó} liga notas. [#rhythm] {C|dó maior}, {Am|lá menor} e {G7|sol com sétima} são cifras. [#chords] O validador aponta erros. [#error]

## piano
Use o piano virtual para inserir notas, pausas, pontos, ligaduras e barras. [#keys] Quebre linhas ou apague. [#piano-tools]

## instrumentos
A tela lista flauta doce, clarineta, quatro saxofones e teclado. [#instrument-list] Afinações orientam a transposição; teclado tem pauta dupla. [#instrument-detail]

## revisao
Na revisão, a prévia acompanha edições. [#preview] Selecione notas para ajustar altura, duração ou ligadura, duplicar, pausar e apagar. [#edit] Notas fora da extensão recebem avisos. [#range]

## ajustes
Transponha o tom e simplifique o ritmo no modo iniciante. [#transpose] Na aba Texto, exiba nomes, ajuste repetições e edite o texto das notas. [#text]

## renderizacao
{VexFlow|Vex Flô} desenha clave de Sol e, no teclado, clave de Fá. [#vexflow] Armaduras, acidentes, compassos, ligaduras, ritornelos e casas um e dois aparecem na pauta. [#notation]

## playback
Toque em Ouvir para conferir a melodia sintetizada com a prévia visível. [#listen] Pare, ajuste e gere a partitura. [#stop]

## adaptacao {chapter="Adaptação e teclado"}
Abra uma música salva e escolha instrumento e notação escrita ou som de concerto. [#destination] A cópia preserva o original; ajuste à mão notas fora da extensão. [#copy] [#manual]

## teclado
No teclado adaptado, distribua a melodia entre as mãos, nota a nota. [#hands] Cifras geram acompanhamento na clave de Fá. [#bass]

## impressao
Confira a prévia em papel {A4|a quatro}, retrato ou paisagem. [#a4] Ajuste margens, escala e primeira página. Imprima [#print] ou gere um PDF [#pdf] para compartilhar; a impressão depende da impressora. [#paper]

## exportacao
Exporte MusicXML para editar em programas de notação ou MIDI para ferramentas musicais digitais. [#formats] Compartilhe os arquivos pelo sistema. [#share]

## offline
A criação e o histórico SQLite funcionam no aparelho, sem servidor ou nuvem para processar as músicas. [#local] Atualizações podem usar internet quando disponíveis. [#updates]

## arquitetura
Texto ou piano vira eventos, transposição, compassos e plano musical. [#flow] {VexFlow|Vex Flô} desenha a prévia para PDF e impressão; MusicXML e MIDI também podem ser exportados. [#outputs]

## encerramento {hold=1.5}
Crie, adapte, visualize, ouça e imprima partituras diretamente do celular. [#closing]
