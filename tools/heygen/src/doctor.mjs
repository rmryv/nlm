// Preflight checks: verifies the ElevenLabs key and the HeyGen session
// cookies before you burn time on a full run.
//
//   node src/doctor.mjs

import { env } from "./config.mjs";
import { launchHeyGen, gotoLoggedIn, shot } from "./browser.mjs";

let ok = true;

// --- ElevenLabs ---
const key = env("ELEVENLABS_API_KEY");
if (!key) {
  console.log("✗ ELEVENLABS_API_KEY is not set (.env)");
  ok = false;
} else {
  try {
    const res = await fetch("https://api.elevenlabs.io/v1/user", {
      headers: { "xi-api-key": key },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const user = await res.json();
    const sub = user.subscription ?? {};
    console.log(
      `✓ ElevenLabs key valid — tier: ${sub.tier ?? "?"}, ` +
        `characters used: ${sub.character_count ?? "?"}/${sub.character_limit ?? "?"}`,
    );
  } catch (e) {
    console.log(`✗ ElevenLabs key rejected: ${e.message}`);
    ok = false;
  }
}

// --- HeyGen session ---
try {
  const { browser, page } = await launchHeyGen();
  try {
    await gotoLoggedIn(page);
    await shot(page, "doctor-home");
    console.log(`✓ HeyGen session valid — landed on ${page.url()}`);
  } finally {
    await browser.close();
  }
} catch (e) {
  console.log(`✗ HeyGen session check failed: ${e.message}`);
  ok = false;
}

process.exit(ok ? 0 : 1);
