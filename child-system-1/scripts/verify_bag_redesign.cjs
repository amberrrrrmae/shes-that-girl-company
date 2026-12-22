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

  console.log('Navigating to http://localhost:5173/ ...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // 1. Open Empty Bag Drawer
  await page.evaluate(() => {
    const bagBtn = document.querySelector('header button[aria-label*="Cart"]');
    if (bagBtn) bagBtn.click();
  });
  await new Promise(r => setTimeout(r, 700));

  const emptyScrollInfo = await page.evaluate(() => {
    const aside = document.querySelector('aside[aria-label="Shopping Bag"]');
    return {
      scrollHeight: aside ? aside.scrollHeight : 0,
      clientHeight: aside ? aside.clientHeight : 0,
      hasScroll: aside ? aside.scrollHeight > aside.clientHeight : false
    };
  });
  console.log('Empty Bag Drawer scroll info:', emptyScrollInfo);

  await page.screenshot({
    path: path.join(artifactDir, 'verify-redesigned-bag-empty.png'),
    fullPage: false
  });
  console.log('Captured verify-redesigned-bag-empty.png');

  // Close bag
  await page.evaluate(() => {
    const closeBtn = document.querySelector('aside[aria-label="Shopping Bag"] button[aria-label="Close bag"]');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // 2. Add an item to bag from shop
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Click "Quick Add" or "Add to Bag" on first product
  await page.evaluate(() => {
    const addBtns = Array.from(document.querySelectorAll('button'));
    const btn = addBtns.find(b => b.textContent.includes('Add') || b.getAttribute('aria-label')?.includes('Add'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Open Populated Bag Drawer
  await page.evaluate(() => {
    const bagBtn = document.querySelector('header button[aria-label*="Cart"]');
    if (bagBtn) bagBtn.click();
  });
  await new Promise(r => setTimeout(r, 700));

  const populatedScrollInfo = await page.evaluate(() => {
    const aside = document.querySelector('aside[aria-label="Shopping Bag"]');
    return {
      scrollHeight: aside ? aside.scrollHeight : 0,
      clientHeight: aside ? aside.clientHeight : 0,
      hasScroll: aside ? aside.scrollHeight > aside.clientHeight : false
    };
  });
  console.log('Populated Bag Drawer scroll info:', populatedScrollInfo);

  await page.screenshot({
    path: path.join(artifactDir, 'verify-redesigned-bag-populated.png'),
    fullPage: false
  });
  console.log('Captured verify-redesigned-bag-populated.png');

  await browser.close();
  console.log('Bag verification completed successfully!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
