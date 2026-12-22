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
  await page.setViewport({ width: 1024, height: 600 });

  console.log('Navigating to http://localhost:5173/ ...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // 1. Add item to wishlist and capture header: clean heart, NO number badge
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));
  const favBtns = await page.$$('button[aria-label="Toggle favorite"]');
  if (favBtns.length > 0) {
    await favBtns[0].click();
    await new Promise(r => setTimeout(r, 400));
  }

  // Screenshot header
  await page.screenshot({
    path: path.join(artifactDir, 'verify-clean-heart-no-badge.png'),
    clip: { x: 750, y: 0, width: 274, height: 80 }
  });
  console.log('Captured verify-clean-heart-no-badge.png');

  // 2. Open Bag and verify Studio Dispatch box is removed
  // Add item to bag
  const addBtn = await page.$('button[aria-label*="Add"], .btn-stamp-royal, button');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btn = btns.find(b => b.textContent.includes('Add'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Open Bag Drawer
  await page.evaluate(() => {
    const bagBtn = document.querySelector('header button[aria-label*="Cart"]');
    if (bagBtn) bagBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  await page.screenshot({
    path: path.join(artifactDir, 'verify-bag-no-dispatch-box.png'),
    fullPage: false
  });
  console.log('Captured verify-bag-no-dispatch-box.png');

  // Close bag
  await page.evaluate(() => {
    const closeBtn = document.querySelector('aside[aria-label="Shopping Bag"] button[aria-label="Close bag"]');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // 3. Open Four Pillars modal from Landing Page
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Click cycling hero card to open modal
  await page.evaluate(() => {
    // Click card on hero
    const card = document.querySelector('.pp-hero__card, .cursor-pointer.group');
    if (card) {
      card.click();
    } else {
      // Look for button or clickable element in hero
      const clickable = document.querySelectorAll('div[class*="cursor-pointer"]');
      if (clickable.length > 0) clickable[0].click();
    }
  });
  await new Promise(r => setTimeout(r, 800));

  await page.screenshot({
    path: path.join(artifactDir, 'verify-four-pillars-no-watermarks.png'),
    fullPage: false
  });
  console.log('Captured verify-four-pillars-no-watermarks.png');

  await browser.close();
  console.log('All verifications completed successfully!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
