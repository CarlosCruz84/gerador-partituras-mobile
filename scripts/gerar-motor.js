// Embute o VexFlow (fonte Bravura) e o motor/motor.js numa página HTML única,
// gravada como string em src/gerado/motorHtml.js. O WebView do app carrega essa
// página sem internet. Roda sozinho no "npm install" (postinstall) ou com "npm run gerar".
const { readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const { join } = require("node:path");

const raiz = join(__dirname, "..");
const vexflow = readFileSync(join(raiz, "node_modules/vexflow/build/cjs/vexflow-bravura.js"), "utf8");
const motor = readFileSync(join(raiz, "motor/motor.js"), "utf8");
const seguro = (js) => js.replace(/<\/script/gi, "<\\/script");

const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=830, user-scalable=yes">
<style id="estilo">body{margin:0;background:#d9dce1}</style></head>
<body><div id="paginas"></div>
<script>${seguro(vexflow)}</script>
<script>${seguro(motor)}</script>
</body></html>`;

mkdirSync(join(raiz, "src/gerado"), { recursive: true });
writeFileSync(
  join(raiz, "src/gerado/motorHtml.js"),
  `// GERADO por scripts/gerar-motor.js — não edite. Edite motor/motor.js e rode "npm run gerar".\nexport const MOTOR_HTML = ${JSON.stringify(html)};\n`,
);
console.log(`Motor gerado: src/gerado/motorHtml.js (${Math.round(html.length / 1024)} KB)`);
