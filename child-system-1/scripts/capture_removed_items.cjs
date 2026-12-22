const puppeteer = require('puppeteer-core');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 600 });

  await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 30000 });

  const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

  // 1. Click Shop in Header
  const buttons = await page.$$('button');
  for (const b of buttons) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.trim() === 'Shop') {
      await b.click();
      break;
    }
  }

  await new Promise(r => setTimeout(r, 1000));
  // Capture Shop Main View
  await page.screenshot({ path: path.join(artifactDir, 'verify-removed-shop-titles.png') });

  // 2. Click Atelier Desk trigger tab
  const deskTab = await page.$('button[title*="Atelier Desk"]');
  if (deskTab) {
    await deskTab.click();
    await new Promise(r => setTimeout(r, 800));

    // Check if the drawer body has any scroll overflow
    const drawerInfo = await page.evaluate(() => {
      const drawerBody = document.querySelector('aside div.overflow-y-auto');
      if (!drawerBody) return null;
      return {
        scrollHeight: drawerBody.scrollHeight,
        clientHeight: drawerBody.clientHeight,
        hasScrollbar: drawerBody.scrollHeight > drawerBody.clientHeight
      };
    });
    console.log('Drawer scroll info:', JSON.stringify(drawerInfo));

    // Capture Open Drawer View
    await page.screenshot({ path: path.join(artifactDir, 'verify-removed-drawer-items.png') });
  }

  await browser.close();
  console.log('Screenshots captured successfully.');
})();
