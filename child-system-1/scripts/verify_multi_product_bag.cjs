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
  await page.setViewport({ width: 1024, height: 700 });

  console.log('Navigating to http://localhost:5173/shop ...');
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Quick add 5 different products from shop
  const addedProducts = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('article'));
    const names = [];
    cards.slice(0, 6).forEach((card, idx) => {
      const title = card.querySelector('h3')?.textContent?.trim();
      const addBtn = card.querySelector('button[title="Add to Bag"], button[aria-label*="Add"]');
      if (addBtn) {
        addBtn.click();
        names.push(title);
      }
    });
    return names;
  });
  console.log('Added products:', addedProducts);

  await new Promise(r => setTimeout(r, 700));

  // Inspect the items in the bag drawer
  const drawerItems = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('aside[aria-label="Shopping Bag"] ul li'));
    return items.map(li => ({
      title: li.querySelector('h3')?.textContent?.trim(),
      spec: li.querySelector('p')?.textContent?.trim(),
      price: li.querySelector('p:last-of-type')?.textContent?.trim(),
      imgSrc: li.querySelector('img')?.getAttribute('src')
    }));
  });
  console.log('Drawer items found:', drawerItems);

  // Take screenshot at top (scroll position = 0)
  await page.screenshot({
    path: path.join(artifactDir, 'verify-bag-scroll-top.png'),
    fullPage: false
  });
  console.log('Captured verify-bag-scroll-top.png');

  // Now scroll the bag container down
  const scrollResult = await page.evaluate(() => {
    const scrollContainer = document.querySelector('aside[aria-label="Shopping Bag"] div.overflow-y-auto');
    if (!scrollContainer) return { error: 'No scroll container' };
    const beforeScroll = scrollContainer.scrollTop;
    scrollContainer.scrollTop = scrollContainer.scrollHeight;
    const afterScroll = scrollContainer.scrollTop;
    return {
      scrollHeight: scrollContainer.scrollHeight,
      clientHeight: scrollContainer.clientHeight,
      beforeScroll,
      afterScroll,
      canScroll: scrollContainer.scrollHeight > scrollContainer.clientHeight
    };
  });
  console.log('Scroll result:', scrollResult);

  await new Promise(r => setTimeout(r, 300));

  // Take screenshot at bottom of scroll
  await page.screenshot({
    path: path.join(artifactDir, 'verify-bag-scroll-bottom.png'),
    fullPage: false
  });
  console.log('Captured verify-bag-scroll-bottom.png');

  // Now scroll BACK UP to top
  const scrollUpResult = await page.evaluate(() => {
    const scrollContainer = document.querySelector('aside[aria-label="Shopping Bag"] div.overflow-y-auto');
    if (!scrollContainer) return { error: 'No scroll container' };
    scrollContainer.scrollTop = 0;
    return {
      scrollTop: scrollContainer.scrollTop
    };
  });
  console.log('Scroll up result (should be 0):', scrollUpResult);

  await browser.close();
  console.log('Verification finished successfully!');
}

run().catch(err => {
  console.error('Error running verification:', err);
  process.exit(1);
});
