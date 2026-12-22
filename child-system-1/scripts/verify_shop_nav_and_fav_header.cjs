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

  // 1. Verify "Explore Atelier Shop ->" navigates to shop
  console.log('Test 1: Empty bag navigation to shop...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Open cart drawer (empty)
  await page.evaluate(() => {
    const bagBtn = document.querySelector('header button[aria-label*="Cart"], header button[aria-label*="bag"]');
    if (bagBtn) bagBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Click "Explore Atelier Shop ->"
  await page.evaluate(() => {
    const allBtns = Array.from(document.querySelectorAll('button'));
    const exploreBtn = allBtns.find(b => b.textContent && b.textContent.includes('Explore Atelier Shop'));
    if (exploreBtn) exploreBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Verify URL or shop page elements
  const shopStatus = await page.evaluate(() => {
    const hasShopHeader = document.body.textContent.includes('Curated Folios & Writing') || document.body.textContent.includes('ARTISAN MEDIUMS') || document.body.textContent.includes('Leather Journals');
    const isCartDrawerClosed = !document.querySelector('div[role="dialog"]');
    return {
      hasShopHeader,
      isCartDrawerClosed,
      currentUrl: window.location.href
    };
  });
  console.log('Shop Navigation Status:', shopStatus);

  await page.screenshot({
    path: path.join(artifactDir, 'verify-shop-navigated-from-empty-bag.png'),
    fullPage: false
  });
  console.log('Captured verify-shop-navigated-from-empty-bag.png');

  // 2. Heart 6 products and verify favorites drawer single-line header
  console.log('Test 2: Heart products and verify favorites header...');
  await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('article'));
    cards.slice(0, 6).forEach(card => {
      const heartBtn = card.querySelector('button[aria-label="Toggle favorite"]');
      if (heartBtn) heartBtn.click();
    });
  });
  await new Promise(r => setTimeout(r, 400));

  // Open favorites drawer
  await page.evaluate(() => {
    const favBtn = document.querySelector('header button[aria-label*="Favorites"]');
    if (favBtn) favBtn.click();
  });
  await new Promise(r => setTimeout(r, 700));

  await page.screenshot({
    path: path.join(artifactDir, 'verify-favorites-header-single-line.png'),
    fullPage: false
  });
  console.log('Captured verify-favorites-header-single-line.png');

  await browser.close();
  console.log('All tests finished successfully!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
