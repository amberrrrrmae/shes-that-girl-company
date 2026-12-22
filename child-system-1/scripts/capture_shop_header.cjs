const puppeteer = require('puppeteer-core');

async function run() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  
  // Click on "Shop" in header
  await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('a, button'));
    const shopLink = links.find(el => el.textContent.trim().toLowerCase() === 'shop');
    if (shopLink) shopLink.click();
  });
  
  await new Promise(r => setTimeout(r, 1500));
  
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/check-shop-header-removed.png' });
  await browser.close();
  console.log('Saved check-shop-header-removed.png');
}
run();
