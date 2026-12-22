import fs from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire("c:/Users/Angelie/.gemini/antigravity/scratch/shes-that-girl/poise-on-paper/package.json");
const puppeteer = require("puppeteer-core");

const BASE = process.env.TEST_URL || "https://dist-woad-eight-66.vercel.app";
const REF_URL = "file:///c:/Users/Angelie/.gemini/antigravity/scratch/shes-that-girl/poise-on-paper/docs/Atelier_Dashboard_Modern_Reference.html";
const SHOT_DIR = "C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/verify-shots";
fs.mkdirSync(SHOT_DIR, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: "new",
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

try {
  // 1. Screenshot reference HTML at 1440x900, 1280x560, 390x844
  const refPage = await browser.newPage();
  await refPage.goto(REF_URL, { waitUntil: "networkidle2", timeout: 30000 });
  for (const vp of [
    { width: 1440, height: 900, name: "1440x900" },
    { width: 1280, height: 560, name: "1280x560" },
    { width: 390, height: 844, name: "390x844" },
  ]) {
    await refPage.setViewport({ width: vp.width, height: vp.height });
    await new Promise((r) => setTimeout(r, 250));
    await refPage.screenshot({ path: `${SHOT_DIR}/ref-${vp.name}.png` });
  }
  await refPage.close();

  // 2. Log in & screenshot live /staff/dashboard + verify sidebar constraints
  const page = await browser.newPage();
  await page.goto(`${BASE}/staff/login`, { waitUntil: "networkidle2", timeout: 45000 });
  await page.type("input[name=email]", "earlrtchrojas.poise@stg.ph");
  await page.type("input[name=password]", "poiseonpaper@1!22");
  await page.click("button[type=submit]");
  await page.waitForSelector("input[inputmode=numeric]", { timeout: 15000 });
  await page.type("input[inputmode=numeric]", "123456");
  await page.click("button[type=submit]");
  await page.waitForSelector("#admin-console-root aside.side", { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 1000));

  for (const vp of [
    { width: 1440, height: 900, name: "1440x900" },
    { width: 1280, height: 560, name: "1280x560" },
    { width: 920, height: 700, name: "920x700" },
  ]) {
    await page.setViewport({ width: vp.width, height: vp.height });
    await new Promise((r) => setTimeout(r, 300));
    const check = await page.evaluate(() => {
      const aside = document.querySelector("#admin-console-root aside.side");
      const nav = aside.querySelector("nav.nav");
      const me = aside.querySelector("button.me");
      const items = aside.querySelectorAll("nav.nav .item");
      const active = aside.querySelector('nav.nav .item[aria-current="page"]');
      const grpVisible = Array.from(aside.querySelectorAll("nav.nav .grp")).some(
        (el) => getComputedStyle(el).display !== "none"
      );
      const nStyle = getComputedStyle(nav);
      const aStyle = getComputedStyle(aside);
      const actStyle = getComputedStyle(active);
      return {
        navScrollHeight: nav.scrollHeight,
        navClientHeight: nav.clientHeight,
        navOverflowY: nStyle.overflowY,
        itemCount: items.length,
        grpVisible,
        meBottom: Math.round(me.getBoundingClientRect().bottom),
        viewportHeight: window.innerHeight,
        asideWidth: aStyle.width,
        activeBg: actStyle.backgroundColor,
        activeColor: actStyle.color,
        rightControlsCount: document.querySelectorAll('[data-testid="topbar-right-cluster"] > *').length,
      };
    });

    assert.ok(
      check.navScrollHeight <= check.navClientHeight,
      `${vp.name}: nav overflows (${check.navScrollHeight} > ${check.navClientHeight})`
    );
    assert.equal(check.navOverflowY, "hidden", `${vp.name}: overflowY should be hidden`);
    assert.equal(check.itemCount, 13, `${vp.name}: itemCount expected 13`);
    assert.ok(
      check.meBottom <= check.viewportHeight + 1,
      `${vp.name}: profile row clipped (${check.meBottom} > ${check.viewportHeight})`
    );
    assert.equal(check.asideWidth, "264px", `${vp.name}: aside width expected 264px`);
    assert.equal(check.rightControlsCount, 4, `${vp.name}: topbar right controls expected 4`);
    if (vp.height <= 700) {
      assert.equal(check.grpVisible, false, `${vp.name}: group captions must hide below/at 700px`);
    }

    console.log(`PASS ${vp.name}: ${JSON.stringify(check)}`);
    if (vp.name === "1440x900" || vp.name === "1280x560") {
      await page.screenshot({ path: `${SHOT_DIR}/live-${vp.name}.png` });
    }
  }

  // Mobile 390x844 screenshot
  await page.setViewport({ width: 390, height: 844 });
  await new Promise((r) => setTimeout(r, 300));
  const mob = await page.evaluate(() => ({
    width: window.innerWidth,
    bentoCols: getComputedStyle(document.querySelector("#admin-console-root .bento")).gridTemplateColumns,
    headSize: getComputedStyle(document.querySelector("#admin-console-root .head h1")).fontSize,
  }));
  console.log(`PASS 390x844: ${JSON.stringify(mob)}`);
  await page.screenshot({ path: `${SHOT_DIR}/live-390x844.png` });
} finally {
  await browser.close();
}
