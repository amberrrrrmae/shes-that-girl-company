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
  await page.setViewport({ width: 1024, height: 500 });

  console.log('1. Verifying Header Account Button Restored...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  await page.screenshot({
    path: path.join(artifactDir, 'verify-header-account-restored.png'),
    clip: { x: 0, y: 0, width: 1024, height: 80 }
  });
  console.log('Captured verify-header-account-restored.png');

  console.log('2. Verifying Favorites Drawer No Scroll with 1 item...');
  // Add 1 item
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 500));
  const favBtns = await page.$$('button[aria-label="Toggle favorite"]');
  if (favBtns.length > 0) {
    await favBtns[0].click();
    await new Promise(r => setTimeout(r, 400));
  }

  // Open Drawer
  await page.evaluate(() => {
    const heartBtn = document.querySelector('header button[aria-label*="Favorites"]');
    if (heartBtn) heartBtn.click();
  });
  await new Promise(r => setTimeout(r, 700));

  const scrollInfo = await page.evaluate(() => {
    const aside = document.querySelector('aside[aria-label="My Favorites"]');
    return {
      scrollHeight: aside ? aside.scrollHeight : 0,
      clientHeight: aside ? aside.clientHeight : 0,
      hasScroll: aside ? aside.scrollHeight > aside.clientHeight : false
    };
  });
  console.log('Populated Favorites Drawer scroll info:', scrollInfo);

  await page.screenshot({
    path: path.join(artifactDir, 'verify-favorites-minimalist-populated.png'),
    fullPage: false
  });
  console.log('Captured verify-favorites-minimalist-populated.png');

  console.log('3. Verifying Login Page Text Edit...');
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  await page.screenshot({
    path: path.join(artifactDir, 'verify-login-petal-points-text.png'),
    clip: { x: 200, y: 350, width: 350, height: 100 }
  });
  console.log('Captured verify-login-petal-points-text.png');

  await browser.close();
  console.log('All verifications completed successfully!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
