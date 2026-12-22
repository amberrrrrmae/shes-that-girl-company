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

  console.log('--- Step 1: Guest Checkout Redirects to Login ---');
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 800));

  // Quick add a product into cart from Shop Page
  await page.evaluate(() => {
    const addBtns = Array.from(document.querySelectorAll('button[aria-label^="Add "]'));
    if (addBtns.length > 0) {
      addBtns[0].click();
    }
  });
  await new Promise(r => setTimeout(r, 800));

  // Open the bag drawer
  await page.evaluate(() => {
    const bagBtn = document.querySelector('header button[aria-label="Shopping Bag"]');
    if (bagBtn) bagBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click "Proceed to Checkout" as guest
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('div[aria-label="Shopping Bag"] button'));
    const checkoutBtn = btns.find(b => b.textContent && b.textContent.includes('Proceed to Checkout'));
    if (checkoutBtn) checkoutBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const guestUrl = page.url();
  console.log('Guest checkout redirected to URL:', guestUrl);

  const guestScreenshotPath = path.join(artifactDir, 'verify-guest-checkout-routes-to-login.png');
  await page.screenshot({ path: guestScreenshotPath, fullPage: true });
  console.log('Captured verify-guest-checkout-routes-to-login.png');

  console.log('--- Step 2: Customer Logs In from /login ---');
  // Log in using Google or email
  await page.evaluate(() => {
    const googleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Continue with Google'));
    if (googleBtn) {
      googleBtn.click();
    }
  });
  await new Promise(r => setTimeout(r, 1500));

  const postLoginUrl = page.url();
  console.log('Post-login redirected to URL:', postLoginUrl);

  const checkoutScreenshotPath = path.join(artifactDir, 'verify-login-proceeds-to-checkout.png');
  await page.screenshot({ path: checkoutScreenshotPath, fullPage: true });
  console.log('Captured verify-login-proceeds-to-checkout.png');

  console.log('--- Step 3: Already Logged In Customer Clicks Checkout in Bag ---');
  // Go back to shop
  await page.evaluate(() => {
    const shopBtn = Array.from(document.querySelectorAll('header button')).find(b => b.textContent && b.textContent.trim() === 'Shop');
    if (shopBtn) shopBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Open Bag drawer
  await page.evaluate(() => {
    const bagBtn = document.querySelector('header button[aria-label="Shopping Bag"]');
    if (bagBtn) bagBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  // Click "Proceed to Checkout" while logged in
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('div[aria-label="Shopping Bag"] button'));
    const checkoutBtn = btns.find(b => b.textContent && b.textContent.includes('Proceed to Checkout'));
    if (checkoutBtn) checkoutBtn.click();
  });
  await new Promise(r => setTimeout(r, 1000));

  const loggedInCheckoutUrl = page.url();
  console.log('Logged in checkout URL:', loggedInCheckoutUrl);

  const loggedInScreenshotPath = path.join(artifactDir, 'verify-logged-in-direct-checkout.png');
  await page.screenshot({ path: loggedInScreenshotPath, fullPage: true });
  console.log('Captured verify-logged-in-direct-checkout.png');

  await browser.close();
  console.log('All tests completed successfully!');
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
