// Histórico de partituras salvas, no próprio aparelho (SQLite). Nada é enviado
// para fora: os arquivos do usuário só saem do aparelho quando ele compartilha.
import * as SQLite from "expo-sqlite";

let banco = null;

function abrir() {
  if (banco) return banco;
  banco = SQLite.openDatabaseSync("gerador-partituras.db");
  banco.execSync(
    "CREATE TABLE IF NOT EXISTS partituras (id TEXT PRIMARY KEY NOT NULL, titulo TEXT, numero INTEGER, atualizada TEXT, dados TEXT NOT NULL)",
  );
  return banco;
}

export function listarPartituras() {
  const linhas = abrir().getAllSync("SELECT dados FROM partituras ORDER BY numero, atualizada DESC");
  return linhas.map((l) => JSON.parse(l.dados));
}

export function salvarPartitura(p) {
  const atual = { ...p, atualizadaEm: new Date().toISOString() };
  abrir().runSync(
    "INSERT OR REPLACE INTO partituras (id, titulo, numero, atualizada, dados) VALUES (?, ?, ?, ?, ?)",
    atual.id,
    atual.titulo,
    Number(atual.numero) || 0,
    atual.atualizadaEm,
    JSON.stringify(atual),
  );
  return atual;
}

export function excluirPartitura(id) {
  abrir().runSync("DELETE FROM partituras WHERE id = ?", id);
}

/** Próximo número livre (numeração sequencial do caderno). */
export function proximoNumero() {
  const r = abrir().getFirstSync("SELECT MAX(numero) AS n FROM partituras");
  return (r && r.n ? r.n : 0) + 1;
}
