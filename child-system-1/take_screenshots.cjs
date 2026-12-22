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

  const breakpoints = [
    { name: 'landing-390px', width: 390, height: 844 },
    { name: 'landing-768px', width: 768, height: 1024 },
    { name: 'landing-1280px', width: 1280, height: 800 },
    { name: 'landing-1920px', width: 1920, height: 1080 }
  ];

  for (const bp of breakpoints) {
    await page.setViewport({ width: bp.width, height: bp.height, deviceScaleFactor: 1 });
    await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
    const outPath = path.join(screenshotsDir, `${bp.name}.png`);
    await page.screenshot({ path: outPath, fullPage: false });
    console.log(`Saved screenshot: ${outPath}`);
  }

  await browser.close();
  console.log('All responsive visual QA screenshots captured successfully.');
}

run().catch((err) => {
  console.error('Screenshot error:', err);
  process.exit(1);
});
