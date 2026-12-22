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
  await page.setViewport({ width: 1200, height: 800 });

  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 800));

  // Add product to bag
  await page.evaluate(() => {
    const addBtns = Array.from(document.querySelectorAll('button[aria-label^="Add "]'));
    if (addBtns.length > 0) addBtns[0].click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Bag is automatically opened by onQuickAdd, or click cart button
  await page.evaluate(() => {
    const bagBtn = document.querySelector('header button[aria-label*="Cart"]');
    if (bagBtn) bagBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click proceed to checkout as guest
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('div[aria-label="Shopping Bag"] button'));
    const checkoutBtn = btns.find(b => b.textContent && b.textContent.includes('Proceed to Checkout'));
    if (checkoutBtn) checkoutBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  console.log('1. Guest click checkout URL:', page.url());

  const guestScreenshotPath = path.join(artifactDir, 'verify-guest-checkout-routes-to-login.png');
  await page.screenshot({ path: guestScreenshotPath, fullPage: true });

  // Click Continue with Google
  await page.evaluate(() => {
    const googleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Continue with Google'));
    if (googleBtn) googleBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));
  console.log('2. Logged in URL:', page.url());

  const checkoutScreenshotPath = path.join(artifactDir, 'verify-login-proceeds-to-checkout.png');
  await page.screenshot({ path: checkoutScreenshotPath, fullPage: true });

  // Now, go to Shop while still logged in
  await page.evaluate(() => {
    const shopBtn = Array.from(document.querySelectorAll('header button')).find(b => b.textContent && b.textContent.trim() === 'Shop');
    if (shopBtn) shopBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));
  console.log('3. Navigated back to Shop while logged in');

  // Open bag using button[aria-label*="Cart"]
  const bagOpened = await page.evaluate(() => {
    const bagBtn = document.querySelector('header button[aria-label*="Cart"]');
    if (bagBtn) {
      bagBtn.click();
      return true;
    }
    return false;
  });
  console.log('Bag opened?', bagOpened);
  await new Promise(r => setTimeout(r, 1000));

  // Click proceed to checkout while logged in
  const clickedCheckout = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('div[aria-label="Shopping Bag"] button'));
    const checkoutBtn = btns.find(b => b.textContent && b.textContent.includes('Proceed to Checkout'));
    if (checkoutBtn) {
      checkoutBtn.click();
      return true;
    }
    return false;
  });
  console.log('Clicked checkout while logged in?', clickedCheckout);
  await new Promise(r => setTimeout(r, 1200));

  const hasCheckoutHeaderAfterDirectClick = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('h1, h2')).some(h => h.textContent && h.textContent.includes('Checkout & Dispatch'));
  });
  console.log('Is Checkout & Dispatch visible after direct click while logged in?', hasCheckoutHeaderAfterDirectClick);

  await page.screenshot({
    path: path.join(artifactDir, 'verify-logged-in-direct-checkout.png'),
    fullPage: true
  });

  await browser.close();
}

run().catch(console.error);
