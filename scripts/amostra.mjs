// Gera amostra/caderno.html com os casos de teste (fotos do caderno) desenhados
// pelo mesmo motor do app, e — se houver Chrome/Edge — o PDF e um PNG da 1ª página.
// Uso: npm run amostra [-- flauta|clarineta|teclado]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { MOTOR_HTML } from "../src/gerado/motorHtml.js";
import { EXEMPLOS } from "../src/nucleo/exemplos.js";
import { novaPartitura } from "../src/nucleo/modelo.js";
import { lerTexto } from "../src/nucleo/parser.js";
import { planejar } from "../src/nucleo/plano.js";

const instrumento = process.argv[2] || "flauta";
const musicas = EXEMPLOS.map((ex) => planejar(novaPartitura({ ...ex, instrumento, eventos: lerTexto(ex.texto).eventos })));
const dados = { musicas, pagina: { orientacao: "retrato" }, primeiraPagina: 5 };
const fimBody = MOTOR_HTML.lastIndexOf("</body>");
const html =
  MOTOR_HTML.slice(0, fimBody) +
  `<script>window.receber({tipo:"desenhar",dados:${JSON.stringify(dados).replace(/</g, "\\u003c")}});
document.title="pronto";</script>` +
  MOTOR_HTML.slice(fimBody);
const pasta = resolve("amostra");
mkdirSync(pasta, { recursive: true });
const arquivo = join(pasta, `caderno-${instrumento}.html`);
writeFileSync(arquivo, html);
console.log(`Gerado ${arquivo}`);

const navegadores = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];
const nav = navegadores.find(existsSync);
if (nav) {
  const url = pathToFileURL(arquivo).href;
  const pdf = join(pasta, `caderno-${instrumento}.pdf`);
  // Para o PDF, a página precisa do HTML de impressão (sem o fundo cinza da prévia).
  const impressao = join(pasta, `impressao-${instrumento}.html`);
  writeFileSync(
    impressao,
    html.replace(`document.title="pronto";`, `document.open();document.write(window.Motor.htmlImpressao());document.close();`),
  );
  const comuns = ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=8000"];
  execFileSync(nav, [...comuns, `--print-to-pdf=${pdf}`, pathToFileURL(impressao).href], { stdio: "ignore" });
  execFileSync(nav, [...comuns, "--window-size=830,3600", `--screenshot=${join(pasta, `previa-${instrumento}.png`)}`, url], { stdio: "ignore" });
  console.log(`PDF: ${pdf}`);
}
