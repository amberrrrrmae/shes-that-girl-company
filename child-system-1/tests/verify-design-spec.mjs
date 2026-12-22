import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire("c:/Users/Angelie/.gemini/antigravity/scratch/shes-that-girl/poise-on-paper/package.json");
const puppeteer = require("puppeteer-core");

const BASE = process.env.TEST_URL || "https://dist-woad-eight-66.vercel.app";
const SHOT_DIR = "C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/verify-shots";
fs.mkdirSync(SHOT_DIR, { recursive: true });

const VIEWPORTS = [
  { width: 1440, height: 900, name: "1440x900" },
  { width: 1280, height: 560, name: "1280x560" },
  { width: 1024, height: 640, name: "1024x640" },
  { width: 920, height: 700, name: "920x700" },
];

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: "new",
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

try {
  const page = await browser.newPage();

  // Log in via live /staff/login flow (2FA 123456) -> builds authenticated storageState
  await page.goto(`${BASE}/staff/login`, { waitUntil: "networkidle2", timeout: 45000 });
  await page.type("input[name=email]", "earlrtchrojas.poise@stg.ph");
  await page.type("input[name=password]", "poiseonpaper@1!22");
  await page.click("button[type=submit]");
  await page.waitForSelector("input[inputmode=numeric]", { timeout: 15000 });
  await page.type("input[inputmode=numeric]", "123456");
  await page.click("button[type=submit]");
  await page.waitForSelector("#admin-console-root aside.atelier-sidebar", { timeout: 15000 });
  await new Promise((r) => setTimeout(r, 700));

  for (const vp of VIEWPORTS) {
    await page.setViewport({ width: vp.width, height: vp.height });
    await new Promise((r) => setTimeout(r, 300));

    const check = await page.evaluate(() => {
      const aside = document.querySelector("#admin-console-root aside.atelier-sidebar");
      const nav = aside.querySelector("nav");
      const footer = aside.querySelector("footer");
      const items = aside.querySelectorAll("button.admin-nav-btn");
      const active = aside.querySelector('button.admin-nav-btn[aria-current="page"]');
      const rightCluster = document.querySelector('[data-testid="topbar-right-cluster"]');

      const aStyle = getComputedStyle(aside);
      const nStyle = getComputedStyle(nav);
      const actStyle = getComputedStyle(active);

      return {
        navScrollHeight: nav.scrollHeight,
        navClientHeight: nav.clientHeight,
        navOverflowY: nStyle.overflowY,
        itemCount: items.length,
        footerBottom: Math.round(footer.getBoundingClientRect().bottom),
        viewportHeight: window.innerHeight,
        asideWidth: aStyle.width,
        asideBg: aStyle.backgroundColor,
        asideBorderRightWidth: aStyle.borderRightWidth,
        asideBorderRightColor: aStyle.borderRightColor,
        activeBg: actStyle.backgroundColor,
        activeColor: actStyle.color,
        topRightCount: rightCluster ? rightCluster.children.length : -1,
      };
    });

    assert.ok(check.navScrollHeight <= check.navClientHeight, `${vp.name}: nav scrolled (${check.navScrollHeight} > ${check.navClientHeight})`);
    assert.equal(check.navOverflowY, "hidden", `${vp.name}: overflowY must be hidden`);
    assert.equal(check.itemCount, 13, `${vp.name}: expected 13 nav items, got ${check.itemCount}`);
    assert.ok(check.footerBottom <= check.viewportHeight + 1, `${vp.name}: footer cut (${check.footerBottom} > ${check.viewportHeight})`);
    assert.equal(check.asideWidth, "248px", `${vp.name}: aside width ${check.asideWidth}`);
    assert.equal(check.asideBg, "rgb(255, 255, 255)", `${vp.name}: aside bg ${check.asideBg}`);
    assert.equal(check.asideBorderRightWidth, "1px", `${vp.name}: border width ${check.asideBorderRightWidth}`);
    assert.equal(check.asideBorderRightColor, "rgb(236, 235, 218)", `${vp.name}: border color ${check.asideBorderRightColor}`);
    assert.equal(check.activeBg, "rgb(246, 233, 234)", `${vp.name}: active bg ${check.activeBg}`);
    assert.equal(check.activeColor, "rgb(103, 16, 18)", `${vp.name}: active color ${check.activeColor}`);
    assert.equal(check.topRightCount, 3, `${vp.name}: top bar right cluster count ${check.topRightCount}`);

    if (["1440x900", "1280x560", "920x700"].includes(vp.name)) {
      await page.screenshot({ path: path.join(SHOT_DIR, `admin-${vp.name}.png`), fullPage: false });
    }
    console.log(`PASS ${vp.name}:`, JSON.stringify(check));
  }

  // Mobile 390x844 screenshot
  await page.setViewport({ width: 390, height: 844 });
  await new Promise((r) => setTimeout(r, 350));
  const mob = await page.evaluate(() => {
    const rightCluster = document.querySelector('[data-testid="topbar-right-cluster"]');
    return {
      width: window.innerWidth,
      topRightCount: rightCluster ? rightCluster.children.length : -1,
    };
  });
  assert.equal(mob.topRightCount, 3, `390x844: top bar right cluster count ${mob.topRightCount}`);
  await page.screenshot({ path: path.join(SHOT_DIR, "admin-390x844.png"), fullPage: false });
  console.log("PASS 390x844:", JSON.stringify(mob));
} finally {
  await browser.close();
}
