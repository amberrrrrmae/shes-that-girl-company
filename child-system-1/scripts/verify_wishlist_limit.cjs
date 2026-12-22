const puppeteer = require('puppeteer-core');
const path = require('path');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

async function run() {
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 800 });

  console.log('Navigating to http://localhost:5173/shop ...');
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Capture Header with the matched account icon
  const headerElem = await page.$('header');
  if (headerElem) {
    await headerElem.screenshot({
      path: path.join(artifactDir, 'verify-header-icons-matched.png')
    });
    console.log('Captured verify-header-icons-matched.png');
  }

  // 1. Add 10 items to favorites
  const addedInfo = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('article'));
    let clicked = 0;
    for (let i = 0; i < cards.length && clicked < 10; i++) {
      const heartBtn = cards[i].querySelector('button[aria-label="Toggle favorite"]');
      if (heartBtn) {
        heartBtn.click();
        clicked++;
      }
    }
    return { clicked };
  });
  console.log('Added items:', addedInfo);
  await new Promise(r => setTimeout(r, 800));

  // 2. Try to add 11th item
  const eleventhResult = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('article'));
    if (cards.length > 10) {
      const heartBtn = cards[10].querySelector('button[aria-label="Toggle favorite"]');
      if (heartBtn) {
        heartBtn.click();
      }
    }
    return true;
  });
  await new Promise(r => setTimeout(r, 800));

  // Capture toast
  await page.screenshot({
    path: path.join(artifactDir, 'verify-wishlist-11th-item-blocked.png'),
    fullPage: false
  });
  console.log('Captured verify-wishlist-11th-item-blocked.png');

  // 3. Open favorites drawer
  await page.evaluate(() => {
    const favBtn = document.querySelector('header button[title="My Favorites"]');
    if (favBtn) favBtn.click();
  });
  await new Promise(r => setTimeout(r, 800));

  const drawerInfo = await page.evaluate(() => {
    const headerTitle = document.querySelector('div[aria-label="My Favorites"] h2')?.parentElement?.textContent?.trim();
    const items = document.querySelectorAll('div[aria-label="My Favorites"] ul li');
    const subheaderText = document.querySelector('div[aria-label="My Favorites"] div:nth-child(2)')?.textContent?.trim();
    return {
      headerTitle,
      itemCount: items.length,
      subheaderText
    };
  });
  console.log('Drawer info:', drawerInfo);

  await page.screenshot({
    path: path.join(artifactDir, 'verify-wishlist-10-limit-drawer.png'),
    fullPage: false
  });
  console.log('Captured verify-wishlist-10-limit-drawer.png');

  await browser.close();
}

run().catch(console.error);
