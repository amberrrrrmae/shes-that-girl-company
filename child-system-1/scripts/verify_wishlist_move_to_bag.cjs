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
  await page.setViewport({ width: 1024, height: 750 });

  console.log('Navigating to http://localhost:5173/shop ...');
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // 1. Heart 4 products
  await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('article'));
    cards.slice(0, 4).forEach(card => {
      const heartBtn = card.querySelector('button[aria-label="Toggle favorite"]');
      if (heartBtn) heartBtn.click();
    });
  });
  await new Promise(r => setTimeout(r, 400));

  // 2. Open favorites drawer
  await page.evaluate(() => {
    const favBtn = document.querySelector('header button[aria-label*="Favorites"]');
    if (favBtn) favBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // 3. Uncheck items at index 1 and 3 (so 0 and 2 remain selected)
  const selectionInfo = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('div[aria-label="My Favorites"] ul li'));
    const checkBtn1 = items[1]?.querySelector('button[aria-label*="Select"], button[aria-label*="Deselect"]');
    const checkBtn3 = items[3]?.querySelector('button[aria-label*="Select"], button[aria-label*="Deselect"]');
    if (checkBtn1) checkBtn1.click();
    if (checkBtn3) checkBtn3.click();

    const footerBtn = document.querySelector('div[aria-label="My Favorites"] div:last-child button');
    return {
      itemsCount: items.length,
      buttonText: footerBtn?.textContent?.trim()
    };
  });
  console.log('Selection info after unchecking 2:', selectionInfo);
  await new Promise(r => setTimeout(r, 300));

  await page.screenshot({
    path: path.join(artifactDir, 'verify-favorites-checkbox-selection.png'),
    fullPage: false
  });
  console.log('Captured verify-favorites-checkbox-selection.png');

  // 4. Click Move to Bag (2)
  await page.evaluate(() => {
    const allBtns = Array.from(document.querySelectorAll('div[aria-label="My Favorites"] button'));
    const moveBtn = allBtns.find(b => b.textContent && b.textContent.includes('Move to Bag'));
    if (moveBtn) moveBtn.click();
  });
  await new Promise(r => setTimeout(r, 700));

  // 5. Close cart drawer
  await page.evaluate(() => {
    const closeBtn = document.querySelector('div[aria-label="Shopping Bag"] button[aria-label="Close bag"]');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // 6. Reopen favorites drawer and verify that only 2 items remain!
  await page.evaluate(() => {
    const favBtn = document.querySelector('header button[aria-label*="Favorites"]');
    if (favBtn) favBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  const remainingInfo = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('div[aria-label="My Favorites"] ul li'));
    const names = items.map(li => li.querySelector('h3')?.textContent?.trim());
    const footerBtn = document.querySelector('div[aria-label="My Favorites"] div:last-child button');
    return {
      remainingCount: items.length,
      names,
      buttonText: footerBtn?.textContent?.trim()
    };
  });
  console.log('Favorites remaining info (should be 2 items):', remainingInfo);

  await page.screenshot({
    path: path.join(artifactDir, 'verify-favorites-unselected-remained.png'),
    fullPage: false
  });
  console.log('Captured verify-favorites-unselected-remained.png');

  // 7. Click Move All to Bag (2) to move the rest
  await page.evaluate(() => {
    const allBtns = Array.from(document.querySelectorAll('div[aria-label="My Favorites"] button'));
    const moveBtn = allBtns.find(b => b.textContent && b.textContent.includes('Move All to Bag'));
    if (moveBtn) moveBtn.click();
  });
  await new Promise(r => setTimeout(r, 700));

  // Close cart drawer
  await page.evaluate(() => {
    const closeBtn = document.querySelector('div[aria-label="Shopping Bag"] button[aria-label="Close bag"]');
    if (closeBtn) closeBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));

  // Reopen favorites drawer to verify it is now completely EMPTY!
  await page.evaluate(() => {
    const favBtn = document.querySelector('header button[aria-label*="Favorites"]');
    if (favBtn) favBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  const emptyInfo = await page.evaluate(() => {
    const hasEmptyText = document.body.textContent.includes('Your wishlist is waiting');
    const items = Array.from(document.querySelectorAll('div[aria-label="My Favorites"] ul li'));
    return {
      isEmpty: hasEmptyText,
      itemsCount: items.length
    };
  });
  console.log('Favorites empty state info (should be empty):', emptyInfo);

  await page.screenshot({
    path: path.join(artifactDir, 'verify-favorites-now-empty.png'),
    fullPage: false
  });
  console.log('Captured verify-favorites-now-empty.png');

  await browser.close();
  console.log('Wishlist move tests completed successfully!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
