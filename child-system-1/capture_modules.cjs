const puppeteer = require('puppeteer-core');
const path = require('path');

async function run() {
  const screenshotsDir = path.join(__dirname, 'screenshots');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });

  // 1. Switch to Manager Console
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Customer View') || b.textContent.includes('View'));
    if (btn) btn.click();
  });
  await new Promise(r => setTimeout(r, 400));
  await page.evaluate(() => {
    const mgrBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Manager'));
    if (mgrBtn) mgrBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(screenshotsDir, 'manager-dashboard.png') });
  console.log('Saved manager-dashboard.png');

  // 2. Click on Analytics module inside Manager Console
  await page.evaluate(() => {
    const analyticsBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Analytics & OLAP'));
    if (analyticsBtn) analyticsBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(screenshotsDir, 'olap-cube-analytics.png') });
  console.log('Saved olap-cube-analytics.png');

  // 3. Switch to Customer Paper Trail
  await page.evaluate(() => {
    const returnBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Return to Public Storefront'));
    if (returnBtn) returnBtn.click();
  });
  await new Promise(r => setTimeout(r, 400));
  await page.evaluate(() => {
    const trailBtn = Array.from(document.querySelectorAll('button')).find(b => b.title && b.title.includes('Account'));
    if (trailBtn) trailBtn.click();
  });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: path.join(screenshotsDir, 'customer-paper-trail.png') });
  console.log('Saved customer-paper-trail.png');

  await browser.close();
}

run().catch(console.error);
