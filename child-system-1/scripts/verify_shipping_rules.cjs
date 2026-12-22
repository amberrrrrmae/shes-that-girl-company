const puppeteer = require('puppeteer-core');
const path = require('path');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

async function run() {
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 900 });

  console.log('Navigating to http://localhost:5173/login ...');
  await page.goto('http://localhost:5173/login', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Log in with Google
  await page.evaluate(() => {
    const googleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Continue with Google'));
    if (googleBtn) googleBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // Navigate to Shop
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 800));

  // Add high-value journal (The Sovereign Noir: 1,280 PHP)
  await page.evaluate(() => {
    const addBtns = Array.from(document.querySelectorAll('button[aria-label^="Add "]'));
    if (addBtns.length > 0) addBtns[0].click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Open Bag drawer
  await page.evaluate(() => {
    const bagBtn = document.querySelector('header button[aria-label*="Cart"]');
    if (bagBtn) bagBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click proceed to checkout
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('div[aria-label="Shopping Bag"] button'));
    const checkoutBtn = btns.find(b => b.textContent && b.textContent.includes('Proceed to Checkout'));
    if (checkoutBtn) checkoutBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  console.log('At checkout URL:', page.url());

  // Step 1: Capture Order Summary with ₱120 Standard Shipping (even with ₱1,280 subtotal)
  await page.screenshot({
    path: path.join(artifactDir, 'verify-checkout-standard-shipping-120.png'),
    fullPage: false
  });
  console.log('Captured verify-checkout-standard-shipping-120.png');

  // Navigate to Step 2: Shipping
  await page.evaluate(() => {
    const contBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Continue to Shipping Method'));
    if (contBtn) contBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Navigate to Step 3: Vouchers
  await page.evaluate(() => {
    const contBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Continue to Vouchers & Points'));
    if (contBtn) contBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));

  // Apply Free Shipping Voucher NEWFREESHIP
  await page.evaluate(() => {
    const voucherCards = Array.from(document.querySelectorAll('div.border-2'));
    const freeShipVoucher = voucherCards.find(c => c.textContent && c.textContent.includes('NEWFREESHIP'));
    if (freeShipVoucher) freeShipVoucher.click();
  });
  await new Promise(r => setTimeout(r, 800));

  await page.screenshot({
    path: path.join(artifactDir, 'verify-checkout-free-shipping-with-voucher.png'),
    fullPage: false
  });
  console.log('Captured verify-checkout-free-shipping-with-voucher.png');

  // Click remove voucher
  await page.evaluate(() => {
    const removeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Remove Voucher'));
    if (removeBtn) removeBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  await page.screenshot({
    path: path.join(artifactDir, 'verify-checkout-reverts-to-120.png'),
    fullPage: false
  });
  console.log('Captured verify-checkout-reverts-to-120.png');

  await browser.close();
  console.log('All shipping tests executed successfully!');
}

run().catch(console.error);
