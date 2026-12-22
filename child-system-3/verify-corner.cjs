const puppeteer = require('C:/Users/Angelie/.gemini/antigravity/scratch/shes-that-girl/node_modules/puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function verifyCorner() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto('http://localhost:3005', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1200));

  const checkResult = await page.evaluate(() => {
    const portal = document.querySelector('nextjs-portal');
    const badge = document.querySelector('aside[aria-label="fitte submark badge"]');
    return {
      hasPortal: !!portal,
      portalDisplay: portal ? window.getComputedStyle(portal).display : null,
      hasSubmarkBadge: !!badge,
      badgeVisible: badge ? window.getComputedStyle(badge).visibility : null
    };
  });

  console.log('Corner verification result:', JSON.stringify(checkResult));
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/scratch/fitte-style-core/screenshots/01-home-desktop.png' });
  await browser.close();
}
verifyCorner();
