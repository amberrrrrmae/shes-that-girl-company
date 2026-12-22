const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

async function run() {
  const screenshotsDir = path.join(__dirname, 'screenshots');
  if (!fs.existsSync(screenshotsDir)) {
    fs.mkdirSync(screenshotsDir, { recursive: true });
  }

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();

  // 1. Mobile 390px (iPhone 14) view with bottom nav
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotsDir, 'mobile-390px-verified.png') });
  console.log('Saved mobile-390px-verified.png');

  // 2. Desktop 1280px landing
  await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotsDir, 'landing-1280px-verified.png') });
  console.log('Saved landing-1280px-verified.png');

  // 3. Manager Console (click Manager Portal button)
  try {
    const managerBtn = await page.$('button[title*="Manager Login"]');
    if (managerBtn) {
      await managerBtn.click();
      await new Promise(r => setTimeout(r, 1000));
      await page.screenshot({ path: path.join(screenshotsDir, 'manager-console-verified.png') });
      console.log('Saved manager-console-verified.png');
    }
  } catch (err) {
    console.error('Manager button err:', err.message);
  }

  await browser.close();
  console.log('Verification screenshots complete.');
}

run().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
