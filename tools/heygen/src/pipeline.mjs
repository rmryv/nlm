// Full pipeline: script text -> ElevenLabs voiceover -> HeyGen video -> MP4.
//
//   node src/pipeline.mjs script.txt --title "Episode 1" [--avatar "Name"]

import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { env, outputDir } from "./config.mjs";
import { generateSpeech } from "./tts.mjs";
import { createVideo } from "./create-video.mjs";

const { values, positionals } = parseArgs({
  options: {
    title: { type: "string" },
    avatar: { type: "string" },
    "skip-tts": { type: "boolean" },
  },
  allowPositionals: true,
});

const scriptFile = positionals[0];
if (!scriptFile || !fs.existsSync(scriptFile)) {
  console.error('Usage: node src/pipeline.mjs <script.txt> --title "My video" [--avatar "Name"] [--skip-tts]');
  process.exit(1);
}

const title =
  values.title ?? path.basename(scriptFile).replace(/\.[^.]+$/, "") + " " + new Date().toISOString().slice(0, 10);
const audioFile = path.join(outputDir, `${title.replace(/[^\w.-]+/g, "_")}.mp3`);

if (values["skip-tts"] && fs.existsSync(audioFile)) {
  console.log(`Reusing existing voiceover: ${audioFile}`);
} else {
  await generateSpeech(fs.readFileSync(scriptFile, "utf8"), audioFile);
}

const video = await createVideo({
  audioFile,
  title,
  avatarName: values.avatar ?? env("HEYGEN_AVATAR_NAME"),
});
console.log(`\nDone: ${video}`);
