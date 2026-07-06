import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const toolRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const outputDir = path.join(toolRoot, "output");
export const debugDir = path.join(outputDir, "debug");

// Minimal .env loader so the tool has zero runtime deps beyond playwright.
const envFile = path.join(toolRoot, ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const [, key, raw] = m;
    if (process.env[key] !== undefined) continue; // real env wins
    process.env[key] = raw.replace(/^["']|["']$/g, "");
  }
}

export function env(key, fallback = "") {
  const v = process.env[key];
  return v === undefined || v === "" ? fallback : v;
}

export function requireEnv(key, hint) {
  const v = env(key);
  if (!v) {
    console.error(`Missing ${key}. ${hint ?? `Set it in ${envFile} (see .env.example).`}`);
    process.exit(1);
  }
  return v;
}

export function ensureDirs() {
  fs.mkdirSync(debugDir, { recursive: true });
}
