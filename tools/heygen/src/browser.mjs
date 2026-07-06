// Shared Playwright session helpers for driving app.heygen.com.

import path from "node:path";
import { chromium } from "playwright";
import { loadHeyGenCookies } from "./cookies.mjs";
import { env, debugDir, ensureDirs } from "./config.mjs";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

let shotCounter = 0;

export async function shot(page, name) {
  ensureDirs();
  const file = path.join(debugDir, `${String(++shotCounter).padStart(2, "0")}-${name}.png`);
  try {
    await page.screenshot({ path: file, fullPage: false });
    console.log(`  [debug] ${file}`);
  } catch {
    /* page may be navigating; screenshots are best-effort */
  }
  return file;
}

export async function launchHeyGen() {
  const cookiesFile = env("HEYGEN_COOKIES_FILE", "./heygen-cookies.json");
  const cookies = loadHeyGenCookies(path.resolve(cookiesFile));
  console.log(`Loaded ${cookies.length} HeyGen cookies from ${cookiesFile}`);

  const browser = await chromium.launch({
    headless: env("HEYGEN_HEADED") !== "1",
    args: ["--disable-blink-features=AutomationControlled"],
  });
  const context = await browser.newContext({
    userAgent: UA,
    viewport: { width: 1600, height: 900 },
    locale: "en-US",
    timezoneId: "America/New_York",
  });
  await context.addCookies(cookies);
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  return { browser, context, page };
}

// Navigate to the HeyGen app and verify the session cookies still work.
export async function gotoLoggedIn(page, url = "https://app.heygen.com/home") {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
  if (/\/(login|signup|sso)/.test(page.url())) {
    await shot(page, "login-redirect");
    throw new Error(
      "HeyGen redirected to the login page — session cookies are missing or expired. " +
        "Re-export cookies from a logged-in browser tab and try again.",
    );
  }
}

// Click the first locator that resolves; used because HeyGen's UI copy
// changes between releases. Each candidate is [description, locatorFactory].
export async function clickFirst(page, candidates, stepName, { timeout = 8_000 } = {}) {
  for (const [desc, make] of candidates) {
    const loc = make(page).first();
    try {
      await loc.waitFor({ state: "visible", timeout });
      await loc.click();
      console.log(`  ${stepName}: clicked ${desc}`);
      return true;
    } catch {
      /* try next candidate */
    }
  }
  await shot(page, `fail-${stepName}`);
  throw new Error(
    `Could not find UI element for step "${stepName}". ` +
      `HeyGen may have changed its interface — see output/debug/ screenshots.`,
  );
}
