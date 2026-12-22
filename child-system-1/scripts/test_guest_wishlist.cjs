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

  console.log('Navigating to http://localhost:5173/shop ...');
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });

  // 1. Reset all state to simulate brand new Guest
  await page.evaluate(() => {
    localStorage.clear();
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Verify that as a guest, wishlist is 0
  const initialWishlistCount = await page.evaluate(() => {
    const badge = document.querySelector('header button[aria-label*="Favorites"] span');
    return badge ? badge.textContent.trim() : '0';
  });
  console.log(`Initial guest favorites count: ${initialWishlistCount}`);

  // Find product card "Toggle favorite" buttons
  const productHeartButtons = await page.$$('button[aria-label="Toggle favorite"]');
  console.log(`Found ${productHeartButtons.length} product card favorite buttons.`);

  if (productHeartButtons.length >= 2) {
    // Click 1st product heart as guest
    await productHeartButtons[0].click();
    console.log('Clicked 1st product card heart button as guest.');
    await new Promise(r => setTimeout(r, 400));

    // Click 2nd product heart as guest
    await productHeartButtons[1].click();
    console.log('Clicked 2nd product card heart button as guest.');
    await new Promise(r => setTimeout(r, 500));
  }

  // Check header badge count
  const guestBadgeCount = await page.evaluate(() => {
    const badge = document.querySelector('header button[aria-label*="Favorites"] span');
    return badge ? badge.textContent.trim() : '0';
  });
  console.log(`Header favorites badge after guest hearting 2 products: ${guestBadgeCount}`);

  // Open Favorites drawer by clicking header favorites button
  await page.evaluate(() => {
    const heartBtn = document.querySelector('header button[aria-label*="Favorites"]');
    if (heartBtn) heartBtn.click();
  });
  await new Promise(r => setTimeout(r, 700));

  // Count items inside guest drawer
  const guestDrawerItems = await page.evaluate(() => {
    const items = document.querySelectorAll('aside[aria-label="My Favorites"] ul li');
    return items.length;
  });
  console.log(`Items in guest favorites drawer: ${guestDrawerItems}`);

  // Screenshot guest favorites drawer
  await page.screenshot({
    path: path.join(artifactDir, 'verify-guest-wishlist-drawer.png'),
    fullPage: false
  });
  console.log('Captured verify-guest-wishlist-drawer.png');

  // Close favorites drawer
  await page.evaluate(() => {
    const closeBtn = document.querySelector('aside[aria-label="My Favorites"] button[aria-label="Close favorites"]');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // 2. Now Navigate to /login to test auto-merge upon login
  console.log('Navigating to http://localhost:5173/login ...');
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Click "Continue with Google"
  const clickedGoogle = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.textContent.includes('Continue with Google'));
    if (btn) {
      btn.click();
      return true;
    }
    return false;
  });
  console.log(`Clicked Continue with Google: ${clickedGoogle}`);
  await new Promise(r => setTimeout(r, 1200));

  // Navigate back to /shop to check merged favorites
  console.log('Navigating back to /shop ...');
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Open favorites drawer
  await page.evaluate(() => {
    const heartBtn = document.querySelector('header button[aria-label*="Favorites"]');
    if (heartBtn) heartBtn.click();
  });
  await new Promise(r => setTimeout(r, 700));

  const mergedDrawerItems = await page.evaluate(() => {
    const items = document.querySelectorAll('aside[aria-label="My Favorites"] ul li');
    return items.length;
  });
  console.log(`Items in favorites drawer after logging in: ${mergedDrawerItems}`);

  // Screenshot merged favorites drawer
  await page.screenshot({
    path: path.join(artifactDir, 'verify-guest-wishlist-merged.png'),
    fullPage: false
  });
  console.log('Captured verify-guest-wishlist-merged.png');

  await browser.close();
  console.log('Test completed successfully!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
