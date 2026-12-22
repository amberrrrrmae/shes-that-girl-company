const puppeteer = require('puppeteer-core');

async function run() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1000));
  
  // Capture Transition 1 & 2 around Daily Stationery Haul
  await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('h2'));
    const h2 = headings.find(h => h.textContent.includes('Daily Stationery Haul'));
    if (h2) h2.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/check-transition-haul.png' });
  console.log('Saved check-transition-haul.png');

  // Capture Transition 2 & 3 around Dream Journal
  await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('h2'));
    const h2 = headings.find(h => h.textContent.includes('Build Your Dream'));
    if (h2) h2.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/check-transition-customizer.png' });
  console.log('Saved check-transition-customizer.png');

  // Capture Transition 4 & 5 around Romanticize Your Desk
  await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('h2'));
    const h2 = headings.find(h => h.textContent.includes('Romanticize Your Desk'));
    if (h2) h2.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/check-transition-desk.png' });
  console.log('Saved check-transition-desk.png');

  // Capture Transition between Romanticize Your Desk and Doodler & Dreamer
  await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('h2'));
    const h2 = headings.find(h => h.textContent.includes('Doodler & Dreamer'));
    if (h2) h2.scrollIntoView({ behavior: 'instant', block: 'start' });
  });
  await new Promise(r => setTimeout(r, 800));
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/check-transition-doodler.png' });
  console.log('Saved check-transition-doodler.png');

  await browser.close();
}
run();
