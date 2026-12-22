const puppeteer = require('puppeteer-core');
const path = require('path');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

async function run() {
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 400 });

  await page.goto('http://localhost:5173', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Screenshot header area
  const headerElem = await page.$('header');
  if (headerElem) {
    await headerElem.screenshot({
      path: path.join(artifactDir, 'verify-account-icon-header-match.png')
    });
    console.log('Captured verify-account-icon-header-match.png');
  }

  await browser.close();
}

run().catch(console.error);
