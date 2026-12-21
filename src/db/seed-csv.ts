import fs from "node:fs";
import path from "node:path";
import { closeDb } from "./index";
import { importCsvDirectoryToPostgres } from "./import-csv";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf-8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

async function main() {
  loadEnvLocal();
  try {
    console.log("Sembrando PostgreSQL desde CSVs de salida_fubb...");
    const result = await importCsvDirectoryToPostgres();
    console.log("Seed completado:", result);
  } catch (err) {
    console.error("Error en seed CSV:", err);
    process.exitCode = 1;
  } finally {
    await closeDb();
  }
}

void main();
