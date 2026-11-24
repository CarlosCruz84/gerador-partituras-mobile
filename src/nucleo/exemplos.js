// Casos de teste: as músicas do caderno de flauta doce (fotos de referência),
// digitadas na sintaxe do app. O ritmo foi transcrito das fotos; onde a foto
// não deixava claro, usei o ritmo mais comum da melodia.

export const EXEMPLOS = [
  {
    numero: 1,
    titulo: "Ode à Alegria",
    autor: "9ª Sinfonia de Beethoven",
    compasso: { num: 4, den: 4 },
    armadura: 0,
    andamento: 100,
    texto: `SI SI DÓ4 RÉ4 | RÉ4 DÓ4 SI LÁ | SOL SOL LÁ SI | SI/4. LÁ/8 LÁ/2
SI SI DÓ4 RÉ4 | RÉ4 DÓ4 SI LÁ | SOL SOL LÁ SI | LÁ/4. SOL/8 SOL/2
LÁ LÁ SI SOL | LÁ SI/8 DÓ4/8 SI SOL | LÁ SI/8 DÓ4/8 SI LÁ | SOL LÁ RÉ4/2
SI SI DÓ4 RÉ4 | RÉ4 DÓ4 SI LÁ | SOL SOL LÁ SI | LÁ/4. SOL/8 SOL/2`,
  },
  {
    numero: 2,
    titulo: "Asa Branca",
    autor: "",
    compasso: { num: 4, den: 4 },
    armadura: 0,
    andamento: 90,
    texto: `P P P SOL/8 LÁ/8 | SI RÉ4 RÉ4 SI | DÓ4/2 DÓ4
SOL/8 LÁ/8 | SI RÉ4 RÉ4 DÓ4 | SI/2
P SOL/8 SOL/8 ||: LÁ SI RÉ4 RÉ4 | DÓ4 SI SOL DÓ4
SI SI/8 LÁ/8 LÁ SI | [1] LÁ/8 LÁ/8 SOL/2 SOL/8 SOL/8 :|| [2] LÁ/8 LÁ/8 SOL/2. ]
Especial:
FÁ4/16 RÉ4/16 MI4/16 DÓ4/16 RÉ4/16 SI/16 DÓ4/16 LÁ/16 SI/16 SOL/16 LÁ/16 SOL/16 MI/16 SOL/16 SI/16 SOL/16
FÁ4/16 RÉ4/16 MI4/16 DÓ4/16 RÉ4/16 SI/16 DÓ4/16 LÁ/16 SI/16 SOL/16 LÁ/16 SOL/16 MI/16 SOL/16 SOL/8`,
  },
  {
    numero: 7,
    titulo: "Romeu e Julieta",
    autor: "",
    compasso: { num: 3, den: 4 },
    armadura: 0,
    andamento: 80,
    texto: `P P/8 LÁ/8 DÓ4/8 SI/8 | MI/2. | P/8 MI/8 SOL/8 MI/8 LÁ
P P/8 LÁ/8 SOL/8 FÁ/8 | SOL/2. | P/8 SOL/8 FÁ/8 MI/8 RÉ
P P/8 MI/8 RÉ/8 DÓ/8 | RÉ MI/2
P P/8 LÁ/8 DÓ4/8 SI/8 | MI/2. | P/8 MI/8 SOL/8 MI/8 LÁ
P/2 LÁ | RÉ4/2. | P RÉ SI~ | SI/2.
MI DÓ4 SI | LÁ SOL DÓ4 | SI LÁ SOL | LÁ/2.
P/2 DÓ4 | MI4/2. | P/2 DÓ4 | RÉ/2. | P/2 MI4 | FÁ4/2. | P/2 RÉ4 | MI4/2.
P/2 DÓ4 | RÉ4/2. | P/2 SIb | DÓ4/2. | P/2 LÁ | SI/2. | P/2 SOL | LÁ/2.`,
  },
  {
    numero: 8,
    titulo: "Brilha brilha estrelinha",
    autor: "Mozart",
    compasso: { num: 4, den: 4 },
    armadura: 0,
    andamento: 100,
    texto: `DÓ DÓ SOL SOL | LÁ LÁ SOL P
FÁ FÁ MI MI | RÉ RÉ DÓ P
SOL SOL FÁ FÁ | MI MI RÉ P
SOL SOL FÁ FÁ | MI MI RÉ P
DÓ DÓ SOL SOL | LÁ LÁ SOL P
FÁ FÁ MI MI | RÉ RÉ DÓ P`,
  },
  {
    numero: 17,
    titulo: "O Ovo",
    autor: "",
    compasso: { num: 2, den: 4 },
    armadura: 0,
    andamento: 72,
    texto: `||: P/8 SOL/8 SOL4/16 FÁ4/16 MI4/16 RÉ4/16 | SI/16 SOL/16 SI/16 RÉ4/16 DÓ4/16 SI/16 LÁ/16 SOL/16 | SI/8 SOL/8 P/8
SI/16 RÉ4/16 | SOL4/16 FÁ4/16 MI4/16 RÉ4/16 SI/16 SOL/16 SI/16 RÉ4/16 | DÓ4/16 SI/16 LÁ/16 SOL/16 P :||
SOL/16 LÁ/16 SI/16 DÓ4/16 RÉ4/16 MI4/16 SOL4/16 FÁ4/16 | MI4/16 RÉ4/16 DÓ4/16 SI/16 SOL/16 SI/16 RÉ4/16 DÓ4/16 | SI/16 LÁ/16 SOL/16 MI/16 SOL/16 LÁ/16 SOL/16 RÉ/16
SOL/16 LÁ/16 SI/16 DÓ4/16 RÉ4/16 MI4/16 SOL4/16 FÁ4/16 | MI4/16 RÉ4/16 DÓ4/16 SI/16 SOL/16 SI/16 RÉ4/16 DÓ4/16 | SI/16 LÁ/16 SOL/16 MI/16 SOL/16 LÁ/16 SOL/16 SOL/16~ | SOL/4 P`,
  },
  {
    numero: 18,
    titulo: "Greensleeves",
    autor: "",
    compasso: { num: 3, den: 4 },
    armadura: 0,
    andamento: 90,
    texto: `P P LÁ | DÓ4/2 RÉ4 | MI4/4. FÁ4/8 MI4 | RÉ4/2 SI | SOL/4.
LÁ/8 SI | DÓ4/2 LÁ | LÁ/4. SOL#/8 LÁ | SI/2 SOL# | MI/2
LÁ | DÓ4/2 RÉ4 | MI4/4. FÁ4/8 MI4 | RÉ4/2 SI | SOL/4.
LÁ/8 SI | DÓ4/4. SI/8 LÁ | SOL#/4. FÁ#/8 SOL# | LÁ/2.
SOL4/2 SOL4 | SOL4/4. FÁ4/8 MI4 | RÉ4/2 SI | SOL/4.
LÁ/8 SI | DÓ4/2 LÁ | LÁ/4. SOL#/8 LÁ | SI/2 SOL# | MI/2 P
SOL4/2 SOL4 | SOL4/4. FÁ4/8 MI4 | RÉ4/2 SI | SOL/4.
LÁ/8 SI | DÓ4/4. SI/8 LÁ | SOL#/4. FÁ#/8 SOL# | LÁ/2.`,
  },
  {
    numero: 20,
    titulo: "Exemplo com cifras",
    autor: "",
    compasso: { num: 4, den: 4 },
    armadura: 0,
    andamento: 90,
    texto: `C Am Dm G7
C F G7 C`,
  },
];
