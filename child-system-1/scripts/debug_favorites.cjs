const puppeteer = require('puppeteer-core');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

(async () => {
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:5173/shop', { waitUntil: 'networkidle0' });
  const result = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const matches = btns.filter(b => (b.getAttribute('aria-label') || '').toLowerCase().includes('favorite'));
    return matches.map(b => ({
      ariaLabel: b.getAttribute('aria-label'),
      tagName: b.tagName
    }));
  });
  console.log('Matches:', result);

  const initialWishlist = await page.evaluate(() => {
    return window.localStorage.getItem('poise_guest_wishlist');
  });
  console.log('Stored guest wishlist in localStorage:', initialWishlist);

  await browser.close();
})();
