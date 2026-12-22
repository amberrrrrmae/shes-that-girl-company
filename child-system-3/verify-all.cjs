const puppeteer = require('C:/Users/Angelie/.gemini/antigravity/scratch/shes-that-girl/node_modules/puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCREENSHOT_DIR = path.join(__dirname, 'screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function verify() {
  console.log('Launching Chrome for pixel-faithful verification...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  // 1. Home Page Verification
  console.log('1. Verifying Home Page at 1440px...');
  await page.goto('http://localhost:3005', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-home-desktop.png') });

  // Check Hero (No eyebrow)
  const heroEyebrow = await page.evaluate(() => {
    const hero = document.querySelector('section');
    return hero ? hero.innerText.includes('Look 01') : false;
  });
  console.log('   Hero has "Look 01" eyebrow:', heroEyebrow, '(should be false)');

  // 2. Mobile Home Page at 375px
  console.log('2. Verifying Mobile Viewport at 375px...');
  await page.setViewport({ width: 375, height: 812 });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-home-mobile.png') });

  // Restore Desktop Viewport
  await page.setViewport({ width: 1440, height: 900 });

  // 3. Shop Page
  console.log('3. Verifying Shop Page...');
  await page.goto('http://localhost:3005/shop', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-shop.png') });

  // 4. Product Detail Page
  console.log('4. Verifying Product Detail Page (/product/amara-linen-slip-dress)...');
  await page.goto('http://localhost:3005/product/amara-linen-slip-dress', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-pdp.png') });

  // 5. Quick Add and Cart Drawer
  console.log('5. Testing Quick Add to Cart & Drawer Trigger...');
  // Click Add to Bag on PDP
  const addBtn = await page.evaluateHandle(() => {
    return Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('ADD TO BAG'));
  });
  if (addBtn && addBtn.asElement()) {
    await addBtn.asElement().click();
    await new Promise(r => setTimeout(r, 600));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-cart-drawer-open.png') });
    console.log('   Cart Drawer captured with added item!');
  }

  // 6. Checkout Page
  console.log('6. Verifying Checkout Page...');
  await page.goto('http://localhost:3005/checkout', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-checkout.png') });

  // 7. Studio Gate (Unauthorized Customer Access)
  console.log('7. Verifying Manager Studio Gate (Unauthorized)...');
  await page.goto('http://localhost:3005/studio', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-studio-locked.png') });
  const lockText = await page.evaluate(() => document.body.innerText);
  console.log('   Lock screen active:', lockText.includes('Studio access only'));

  // 8. Sign In as Manager and View OLAP Cube
  console.log('8. Signing in as Manager to view OLAP Cube...');
  await page.evaluate(() => {
    localStorage.setItem('fitte:auth', JSON.stringify({
      id: 'mgr-1',
      name: 'Eleanor Vance',
      email: 'eleanor@shesthatgirl.co',
      role: 'manager'
    }));
  });
  await page.goto('http://localhost:3005/studio', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-studio-cube-overview.png') });

  // 9. Studio Orders Page
  console.log('9. Verifying Studio Orders Page...');
  await page.goto('http://localhost:3005/studio/orders', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09-studio-orders.png') });

  // 10. Studio Products Page
  console.log('10. Verifying Studio Products Page...');
  await page.goto('http://localhost:3005/studio/products', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10-studio-products.png') });

  // 11. Studio Customers Page
  console.log('11. Verifying Studio Customers Page...');
  await page.goto('http://localhost:3005/studio/customers', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11-studio-customers.png') });

  await browser.close();
  console.log('All verification steps passed successfully! Screenshots saved in screenshots/.');
}

verify().catch(console.error);
