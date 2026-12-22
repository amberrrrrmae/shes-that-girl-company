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

  // 1. Desktop Customiser View (1280px)
  await page.setViewport({ width: 1280, height: 850, deviceScaleFactor: 1 });
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  
  // Click "Customise" in header
  const customiseBtns = await page.$$('button');
  for (const b of customiseBtns) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Customise') && !text.includes('Bar')) {
      await b.click();
      break;
    }
  }
  await new Promise(r => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(screenshotsDir, 'customizer-desktop-verified.png') });
  console.log('Saved customizer-desktop-verified.png');

  // 2. Mobile Customiser View (390px)
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.screenshot({ path: path.join(screenshotsDir, 'customizer-mobile-390px-verified.png') });
  console.log('Saved customizer-mobile-390px-verified.png');

  // 3. Landing page with Ana Tomy 4-Step Process & Physical Atelier Bars
  await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  // Click Home in top logo
  const homeLogo = await page.$('img[alt*="Poise on Paper"]');
  if (homeLogo) await homeLogo.click();
  else await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: path.join(screenshotsDir, 'landing-ana-tomy-process.png') });
  console.log('Saved landing-ana-tomy-process.png');

  await browser.close();
  console.log('Ana Tomy inspiration screenshots captured successfully.');
}

run().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
