// Create a HeyGen avatar video through the web interface (no API credits):
// upload a voiceover MP3, pick an avatar, submit, wait for the render,
// download the MP4.
//
//   node src/create-video.mjs output/voice.mp3 --title "My video" [--avatar "Name"]
//
// Every step drops a screenshot in output/debug/ so selector breakage after
// a HeyGen UI update is easy to diagnose.

import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { env, outputDir } from "./config.mjs";
import { launchHeyGen, gotoLoggedIn, clickFirst, shot } from "./browser.mjs";

const PROJECTS_URL = "https://app.heygen.com/projects";

async function openEditor(page) {
  await gotoLoggedIn(page, "https://app.heygen.com/home");
  await shot(page, "home");

  await clickFirst(
    page,
    [
      ["'Create video' button", (p) => p.getByRole("button", { name: /create video/i })],
      ["'Create video' text", (p) => p.getByText(/^create video$/i)],
      ["'Create' button", (p) => p.getByRole("button", { name: /^create$/i })],
    ],
    "create-video",
  );

  // Orientation dialog (Landscape/Portrait) appears for new drafts.
  await clickFirst(
    page,
    [
      ["'Landscape' option", (p) => p.getByText(/landscape/i)],
      ["'Create blank video' option", (p) => p.getByText(/blank/i)],
    ],
    "orientation",
    { timeout: 6_000 },
  ).catch(() => console.log("  orientation: no dialog shown, continuing"));

  // Some flows need one more confirm click to enter the editor.
  await clickFirst(
    page,
    [
      ["'Create in AI Studio'", (p) => p.getByRole("button", { name: /ai studio|create video|continue/i })],
    ],
    "enter-editor",
    { timeout: 5_000 },
  ).catch(() => {});

  await page.waitForURL(/\/(create|draft|studio|editor)/, { timeout: 30_000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
  await shot(page, "editor");
}

async function selectAvatar(page, avatarName) {
  if (!avatarName) return;
  await clickFirst(
    page,
    [
      ["'Avatar' sidebar tab", (p) => p.getByRole("tab", { name: /avatar/i })],
      ["'Avatar' text tab", (p) => p.getByText(/^avatars?$/i)],
    ],
    "avatar-tab",
  );
  const search = page.getByPlaceholder(/search/i).first();
  if (await search.isVisible().catch(() => false)) {
    await search.fill(avatarName);
    await page.waitForTimeout(1_500);
  }
  await clickFirst(
    page,
    [[`avatar '${avatarName}'`, (p) => p.getByText(avatarName, { exact: false })]],
    "avatar-pick",
    { timeout: 10_000 },
  );
  await shot(page, "avatar-selected");
}

async function uploadAudio(page, audioFile) {
  // Switch the script panel from text to uploaded-audio mode.
  await clickFirst(
    page,
    [
      ["'Audio' script tab", (p) => p.getByRole("tab", { name: /audio/i })],
      ["'Audio' text", (p) => p.getByText(/^audio$/i)],
      ["'Voiceover' text", (p) => p.getByText(/voice ?over/i)],
      ["'Upload audio' text", (p) => p.getByText(/upload (your )?audio/i)],
    ],
    "audio-mode",
  );
  await shot(page, "audio-mode");

  // Prefer a real file input; fall back to catching the file chooser.
  const input = page.locator('input[type="file"]').last();
  if ((await input.count()) > 0) {
    await input.setInputFiles(audioFile);
  } else {
    const chooserPromise = page.waitForEvent("filechooser", { timeout: 10_000 });
    await clickFirst(
      page,
      [
        ["'Upload' button", (p) => p.getByRole("button", { name: /upload/i })],
        ["'Upload' text", (p) => p.getByText(/upload/i)],
      ],
      "audio-upload-click",
    );
    const chooser = await chooserPromise;
    await chooser.setFiles(audioFile);
  }
  console.log(`  uploading ${audioFile} ...`);
  // Wait for the upload/transcode to finish: spinner gone, waveform/duration shown.
  await page.waitForTimeout(3_000);
  await page
    .waitForFunction(() => !document.querySelector('[class*="loading" i],[class*="uploading" i]'), null, {
      timeout: 180_000,
    })
    .catch(() => {});
  await shot(page, "audio-uploaded");
}

async function setTitle(page, title) {
  const candidates = [
    page.getByPlaceholder(/untitled/i),
    page.getByText(/untitled video/i),
    page.locator('[class*="title" i] input'),
  ];
  for (const loc of candidates) {
    const el = loc.first();
    if (await el.isVisible().catch(() => false)) {
      await el.click({ clickCount: 3 });
      await page.keyboard.type(title);
      await page.keyboard.press("Enter");
      console.log(`  title set: ${title}`);
      return;
    }
  }
  console.warn("  could not set title; the draft will stay 'Untitled Video'");
}

async function submit(page) {
  await clickFirst(
    page,
    [
      ["'Submit' button", (p) => p.getByRole("button", { name: /^submit$/i })],
      ["'Generate' button", (p) => p.getByRole("button", { name: /generate/i })],
    ],
    "submit",
  );
  // Confirmation dialog ("Submit video?" with resolution options).
  await clickFirst(
    page,
    [
      ["confirm 'Submit'", (p) => p.getByRole("dialog").getByRole("button", { name: /submit|generate|confirm/i })],
      ["confirm button", (p) => p.getByRole("button", { name: /^(submit|confirm)$/i })],
    ],
    "submit-confirm",
    { timeout: 8_000 },
  ).catch(() => console.log("  submit-confirm: no dialog shown, continuing"));
  await shot(page, "submitted");
}

async function waitForRender(page, title, timeoutMin) {
  const deadline = Date.now() + timeoutMin * 60_000;
  console.log(`Waiting for render (up to ${timeoutMin} min)...`);
  while (Date.now() < deadline) {
    await gotoLoggedIn(page, PROJECTS_URL);
    await page.waitForTimeout(3_000);
    const card = page
      .locator('[class*="card" i], [class*="item" i], a')
      .filter({ hasText: title })
      .first();
    if (await card.isVisible().catch(() => false)) {
      const text = ((await card.textContent()) ?? "").toLowerCase();
      if (/failed|error/.test(text)) {
        await shot(page, "render-failed");
        throw new Error(`HeyGen reports the video failed: "${text.slice(0, 200)}"`);
      }
      if (!/(\d+\s*%|processing|rendering|queued|generating|pending)/.test(text)) {
        console.log("Render complete.");
        await shot(page, "render-done");
        return card;
      }
      const pct = text.match(/\d+\s*%/)?.[0] ?? "in progress";
      console.log(`  still rendering (${pct}), checking again in 60s`);
    } else {
      console.log("  video not yet visible in projects list, checking again in 60s");
    }
    await page.waitForTimeout(60_000);
  }
  throw new Error(`Timed out after ${timeoutMin} min waiting for the render to finish.`);
}

async function downloadVideo(page, card, title) {
  await card.click();
  await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
  await shot(page, "video-page");

  const downloadPromise = page.waitForEvent("download", { timeout: 300_000 });
  await clickFirst(
    page,
    [
      ["'Download' button", (p) => p.getByRole("button", { name: /download/i })],
      ["'Download' text", (p) => p.getByText(/^download$/i)],
    ],
    "download",
  );
  // A quality/format dialog may appear; confirm the default.
  await clickFirst(
    page,
    [
      ["dialog 'Download'", (p) => p.getByRole("dialog").getByRole("button", { name: /download|confirm/i })],
    ],
    "download-confirm",
    { timeout: 6_000 },
  ).catch(() => {});

  const download = await downloadPromise;
  const safe = title.replace(/[^\w.-]+/g, "_");
  const dest = path.join(outputDir, `${safe}.mp4`);
  await download.saveAs(dest);
  console.log(`Downloaded: ${dest}`);
  return dest;
}

export async function createVideo({ audioFile, title, avatarName }) {
  if (!fs.existsSync(audioFile)) {
    throw new Error(`Audio file not found: ${audioFile}`);
  }
  const { browser, page } = await launchHeyGen();
  try {
    await openEditor(page);
    await selectAvatar(page, avatarName);
    await uploadAudio(page, path.resolve(audioFile));
    await setTitle(page, title);
    await submit(page);
    const card = await waitForRender(page, title, Number(env("HEYGEN_RENDER_TIMEOUT_MIN", "180")));
    return await downloadVideo(page, card, title);
  } finally {
    await browser.close();
  }
}

const isMain = process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]));
if (isMain) {
  const { values, positionals } = parseArgs({
    options: {
      title: { type: "string" },
      avatar: { type: "string" },
    },
    allowPositionals: true,
  });
  const audioFile = positionals[0];
  if (!audioFile) {
    console.error('Usage: node src/create-video.mjs <voice.mp3> --title "My video" [--avatar "Name"]');
    process.exit(1);
  }
  await createVideo({
    audioFile,
    title: values.title ?? `nlm video ${new Date().toISOString().slice(0, 16).replace("T", " ")}`,
    avatarName: values.avatar ?? env("HEYGEN_AVATAR_NAME"),
  });
}
