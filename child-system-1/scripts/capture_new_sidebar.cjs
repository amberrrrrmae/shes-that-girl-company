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
  
  // Open the new drawer by clicking "Atelier Desk" tab on left edge
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const btn = buttons.find(b => b.getAttribute('aria-label') === 'Open Atelier Desk Filters' || b.textContent.includes('Atelier Desk'));
    if (btn) btn.click();
  });
  
  // Wait for the spring animation to settle
  await new Promise(r => setTimeout(r, 800));
  
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/check-new-animated-sidebar-open.png' });
  console.log('Saved check-new-animated-sidebar-open.png');
  
  await browser.close();
}
run();
