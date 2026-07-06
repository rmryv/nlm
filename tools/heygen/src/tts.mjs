// ElevenLabs text-to-speech: script text in, one MP3 out.
//
//   node src/tts.mjs script.txt -o output/voice.mp3
//   node src/tts.mjs --text "Hello world" -o output/voice.mp3
//
// Long scripts are split at sentence boundaries into <=4000-char chunks
// (the API rejects very long requests). Chunks are generated with
// previous_text/next_text conditioning so prosody stays continuous, then
// stitched back together with ffmpeg when available.

import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { env, requireEnv, outputDir, ensureDirs } from "./config.mjs";

const API = "https://api.elevenlabs.io/v1";
const CHUNK_LIMIT = 4000;

export function chunkScript(text, limit = CHUNK_LIMIT) {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (clean.length <= limit) return [clean];
  // Split on sentence enders / blank lines, then greedily repack.
  const parts = clean.split(/(?<=[.!?])\s+|\n{2,}/).filter((p) => p.trim());
  const chunks = [];
  let cur = "";
  for (const part of parts) {
    if (cur && cur.length + part.length + 1 > limit) {
      chunks.push(cur);
      cur = part;
    } else {
      cur = cur ? `${cur} ${part}` : part;
    }
    // A single sentence longer than the limit gets hard-split.
    while (cur.length > limit) {
      chunks.push(cur.slice(0, limit));
      cur = cur.slice(limit);
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

async function ttsChunk(text, { prev, next }) {
  const voice = env("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM");
  const body = {
    text,
    model_id: env("ELEVENLABS_MODEL_ID", "eleven_multilingual_v2"),
    voice_settings: {
      stability: Number(env("ELEVENLABS_STABILITY", "0.5")),
      similarity_boost: Number(env("ELEVENLABS_SIMILARITY", "0.75")),
    },
  };
  if (prev) body.previous_text = prev.slice(-500);
  if (next) body.next_text = next.slice(0, 500);

  const res = await fetch(`${API}/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: {
      "xi-api-key": requireEnv("ELEVENLABS_API_KEY"),
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`ElevenLabs TTS failed (${res.status}): ${await res.text()}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

function findFfmpeg() {
  const candidates = ["ffmpeg"];
  const pw = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (pw && fs.existsSync(pw)) {
    for (const dir of fs.readdirSync(pw)) {
      if (dir.startsWith("ffmpeg")) {
        for (const bin of fs.readdirSync(path.join(pw, dir))) {
          candidates.push(path.join(pw, dir, bin));
        }
      }
    }
  }
  for (const c of candidates) {
    try {
      execFileSync(c, ["-version"], { stdio: "ignore" });
      return c;
    } catch {
      /* try next */
    }
  }
  return null;
}

function stitch(buffers, outFile) {
  if (buffers.length === 1) {
    fs.writeFileSync(outFile, buffers[0]);
    return;
  }
  const ffmpeg = findFfmpeg();
  if (!ffmpeg) {
    // Raw MP3 frame concatenation: not byte-perfect but universally playable,
    // and HeyGen re-encodes the audio anyway.
    console.warn("ffmpeg not found; falling back to raw MP3 concatenation");
    fs.writeFileSync(outFile, Buffer.concat(buffers));
    return;
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tts-"));
  try {
    const list = buffers.map((buf, i) => {
      const f = path.join(tmp, `chunk-${i}.mp3`);
      fs.writeFileSync(f, buf);
      return `file '${f}'`;
    });
    const listFile = path.join(tmp, "list.txt");
    fs.writeFileSync(listFile, list.join("\n"));
    execFileSync(ffmpeg, ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", outFile], {
      stdio: ["ignore", "ignore", "inherit"],
    });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

export async function generateSpeech(text, outFile) {
  ensureDirs();
  const chunks = chunkScript(text);
  console.log(`Generating speech: ${text.length} chars in ${chunks.length} chunk(s)`);
  const buffers = [];
  for (let i = 0; i < chunks.length; i++) {
    console.log(`  chunk ${i + 1}/${chunks.length} (${chunks[i].length} chars)`);
    buffers.push(
      await ttsChunk(chunks[i], {
        prev: i > 0 ? chunks[i - 1] : "",
        next: i < chunks.length - 1 ? chunks[i + 1] : "",
      }),
    );
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  stitch(buffers, outFile);
  const kb = Math.round(fs.statSync(outFile).size / 1024);
  console.log(`Wrote ${outFile} (${kb} KB)`);
  return outFile;
}

const isMain = process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]));
if (isMain) {
  const { values, positionals } = parseArgs({
    options: {
      text: { type: "string" },
      output: { type: "string", short: "o" },
    },
    allowPositionals: true,
  });
  const text = values.text ?? (positionals[0] ? fs.readFileSync(positionals[0], "utf8") : null);
  if (!text) {
    console.error("Usage: node src/tts.mjs <script.txt> [-o out.mp3]  |  --text '...'");
    process.exit(1);
  }
  const out = values.output ?? path.join(outputDir, "voice.mp3");
  await generateSpeech(text, out);
}
