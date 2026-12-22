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

  // Heart 6 products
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

  // Capture top view of favorites drawer
  await page.screenshot({
    path: path.join(artifactDir, 'verify-favorites-top-view.png'),
    fullPage: false
  });
  console.log('Captured verify-favorites-top-view.png');

  // Click Move All to Bag
  await page.evaluate(() => {
    const allBtns = Array.from(document.querySelectorAll('div[role="dialog"] button'));
    const target = allBtns.find(b => b.textContent && b.textContent.includes('Move All to Bag'));
    if (target) target.click();
  });
  await new Promise(r => setTimeout(r, 700));

  // In the cart drawer, click Proceed to Checkout
  await page.evaluate(() => {
    const allBtns = Array.from(document.querySelectorAll('div[role="dialog"] button'));
    const checkoutBtn = allBtns.find(b => b.textContent && b.textContent.includes('Proceed to Checkout'));
    if (checkoutBtn) checkoutBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Check that the auth modal is completely absent and checkout page is visible
  const status = await page.evaluate(() => {
    const hasAuthText = document.body.textContent.includes('Member Benefits on This Order') || document.body.textContent.includes('Autofill Seed Customer');
    const onCheckout = document.body.textContent.includes('Checkout') || document.body.textContent.includes('Shipping Address') || document.body.textContent.includes('Delivery Address') || document.body.textContent.includes('Payment');
    return {
      hasAuthModal: hasAuthText,
      onCheckout: onCheckout
    };
  });
  console.log('Direct Checkout Status (hasAuthModal must be false):', status);

  await page.screenshot({
    path: path.join(artifactDir, 'verify-guest-direct-checkout.png'),
    fullPage: false
  });
  console.log('Captured verify-guest-direct-checkout.png');

  await browser.close();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
