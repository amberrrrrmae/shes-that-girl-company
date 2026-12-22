const puppeteer = require('puppeteer-core');

async function run() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  
  // Go to Shop
  await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a, button'));
    const shopLink = links.find(el => el.textContent.trim().toLowerCase() === 'shop');
    if (shopLink) shopLink.click();
  });
  
  await new Promise(r => setTimeout(r, 1200));
  
  // 1. Screenshot of the Shop page with category row and Refine Filters removed
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/check-shop-clean-top.png' });
  console.log('Saved check-shop-clean-top.png');
  
  // 2. Open drawer by clicking the left sticky tab
  await page.evaluate(() => {
    const btn = document.querySelector('button[title*="Atelier Desk"]');
    if (btn) btn.click();
  });
  
  await new Promise(r => setTimeout(r, 900));
  
  // Screenshot of the redesigned artistic cartoon drawer
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/check-redesigned-artist-drawer.png' });
  console.log('Saved check-redesigned-artist-drawer.png');
  
  await browser.close();
}
run();
