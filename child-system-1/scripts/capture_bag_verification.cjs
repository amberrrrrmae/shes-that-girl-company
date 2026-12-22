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
  await page.setViewport({ width: 1024, height: 750 });

  console.log('Navigating to http://localhost:5173/shop ...');
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Quick-add first 5 products
  await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('article'));
    cards.slice(0, 5).forEach(card => {
      const btn = card.querySelector('button[title="Add to Bag"], button[aria-label*="Add"]');
      if (btn) btn.click();
    });
  });

  await new Promise(r => setTimeout(r, 700));

  // Capture top view of drawer
  await page.screenshot({
    path: path.join(artifactDir, 'verify-bag-top-view.png'),
    fullPage: false
  });
  console.log('Captured verify-bag-top-view.png');

  // Scroll down inside the drawer container
  await page.evaluate(() => {
    const scrollContainer = document.querySelector('div[role="dialog"] div.overflow-y-auto');
    if (scrollContainer) {
      scrollContainer.scrollTop = scrollContainer.scrollHeight;
    }
  });

  await new Promise(r => setTimeout(r, 400));

  // Capture bottom view of drawer
  await page.screenshot({
    path: path.join(artifactDir, 'verify-bag-bottom-view.png'),
    fullPage: false
  });
  console.log('Captured verify-bag-bottom-view.png');

  // Verify scrolling back up to 0
  const canScrollUp = await page.evaluate(() => {
    const scrollContainer = document.querySelector('div[role="dialog"] div.overflow-y-auto');
    if (!scrollContainer) return false;
    scrollContainer.scrollTop = 0;
    return scrollContainer.scrollTop === 0;
  });
  console.log('Can scroll back up to 0:', canScrollUp);

  await browser.close();
  console.log('Finished capturing verification screenshots');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
