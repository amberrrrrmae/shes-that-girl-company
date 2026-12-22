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

  // 1. Capture Header & Top Navigation (1280px Desktop)
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotsDir, 'professional-header-1280px.png'), clip: { x: 0, y: 0, width: 1280, height: 180 } });
  console.log('Saved professional-header-1280px.png');

  // Full landing viewport
  await page.screenshot({ path: path.join(screenshotsDir, 'professional-landing-1280px.png') });
  console.log('Saved professional-landing-1280px.png');

  // 2. Capture Mobile Header (390px iPhone)
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotsDir, 'professional-header-390px.png'), clip: { x: 0, y: 0, width: 390, height: 160 } });
  console.log('Saved professional-header-390px.png');

  await browser.close();
  console.log('Header visual verification complete.');
}

run().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
