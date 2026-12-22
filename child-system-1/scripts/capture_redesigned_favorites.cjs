const puppeteer = require('puppeteer-core');
const path = require('path');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

async function run() {
  const browser = await puppeteer.launch({
    executablePath: edgePath,
    headless: true,
    args: ['--no-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  console.log('Navigating to http://localhost:5173/ ...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // 1. Capture Header without circled account button
  await page.screenshot({
    path: path.join(artifactDir, 'verify-header-no-account-btn.png'),
    clip: { x: 0, y: 0, width: 1280, height: 90 }
  });
  console.log('Captured verify-header-no-account-btn.png');

  // 2. Click the Heart icon in the header when empty as guest
  await page.evaluate(() => {
    const heartBtn = document.querySelector('header button[aria-label*="Favorites"]');
    if (heartBtn) heartBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Capture Empty State of redesigned FavoritesDrawer
  await page.screenshot({
    path: path.join(artifactDir, 'verify-redesigned-favorites-empty.png'),
    fullPage: false
  });
  console.log('Captured verify-redesigned-favorites-empty.png');

  // Close favorites drawer
  await page.evaluate(() => {
    const closeBtn = document.querySelector('aside[aria-label="My Favorites"] button[aria-label="Close favorites"]');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // 3. Navigate to /shop and heart 2 products
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Click hearts on two product cards
  const favBtns = await page.$$('button[aria-label="Toggle favorite"]');
  if (favBtns.length >= 2) {
    await favBtns[0].click();
    await new Promise(r => setTimeout(r, 350));
    await favBtns[1].click();
    await new Promise(r => setTimeout(r, 350));
  }

  // Open Favorites drawer with populated items
  await page.evaluate(() => {
    const heartBtn = document.querySelector('header button[aria-label*="Favorites"]');
    if (heartBtn) heartBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Capture Populated State of redesigned FavoritesDrawer
  await page.screenshot({
    path: path.join(artifactDir, 'verify-redesigned-favorites-populated.png'),
    fullPage: false
  });
  console.log('Captured verify-redesigned-favorites-populated.png');

  await browser.close();
  console.log('All verification captures completed successfully!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
