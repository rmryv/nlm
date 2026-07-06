// Convert an exported HeyGen cookie file into Playwright cookies.
// Accepts: Cookie-Editor/EditThisCookie JSON, Netscape cookies.txt,
// or a raw Cookie header string ("a=b; c=d").

import fs from "node:fs";

function normalizeSameSite(v) {
  const s = String(v ?? "").toLowerCase();
  if (s.includes("strict")) return "Strict";
  if (s.includes("none") || s === "no_restriction") return "None";
  return "Lax";
}

function fromJsonExport(items) {
  return items
    .filter((c) => c.name && (c.domain ?? "").includes("heygen"))
    .map((c) => ({
      name: c.name,
      value: String(c.value ?? ""),
      domain: c.domain.startsWith(".") || !c.hostOnly ? c.domain : c.domain,
      path: c.path ?? "/",
      expires: c.expirationDate ? Math.floor(c.expirationDate) : -1,
      httpOnly: Boolean(c.httpOnly),
      secure: Boolean(c.secure ?? true),
      sameSite: normalizeSameSite(c.sameSite),
    }));
}

function fromNetscape(text) {
  const cookies = [];
  for (const line of text.split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const f = line.split("\t");
    if (f.length < 7 || !f[0].includes("heygen")) continue;
    cookies.push({
      name: f[5],
      value: f[6].trim(),
      domain: f[0],
      path: f[2] || "/",
      expires: Number(f[4]) || -1,
      httpOnly: false,
      secure: f[3].toUpperCase() === "TRUE",
      sameSite: "Lax",
    });
  }
  return cookies;
}

function fromHeaderString(text) {
  return text
    .trim()
    .split(/;\s*/)
    .filter((p) => p.includes("="))
    .map((pair) => {
      const idx = pair.indexOf("=");
      return {
        name: pair.slice(0, idx).trim(),
        value: pair.slice(idx + 1).trim(),
        domain: ".heygen.com",
        path: "/",
        expires: -1,
        httpOnly: false,
        secure: true,
        sameSite: "Lax",
      };
    });
}

export function loadHeyGenCookies(file) {
  if (!fs.existsSync(file)) {
    throw new Error(
      `Cookie file not found: ${file}\n` +
        `Export your app.heygen.com cookies (Cookie-Editor extension -> Export JSON) and save them there.`,
    );
  }
  const text = fs.readFileSync(file, "utf8");
  let cookies;
  try {
    const json = JSON.parse(text);
    const items = Array.isArray(json) ? json : (json.cookies ?? []);
    cookies = fromJsonExport(items);
  } catch {
    cookies = text.includes("\t") ? fromNetscape(text) : fromHeaderString(text);
  }
  if (!cookies.length) {
    throw new Error(`No heygen.com cookies found in ${file}. Did you export from app.heygen.com while logged in?`);
  }
  return cookies;
}
