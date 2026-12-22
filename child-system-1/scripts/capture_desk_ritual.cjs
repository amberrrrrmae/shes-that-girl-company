const puppeteer = require('puppeteer-core');

async function run() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1000));
  
  // Scroll to "Romanticize Your Desk" section
  const sectionFound = await page.evaluate(() => {
    const headings = Array.from(document.querySelectorAll('h2'));
    const h2 = headings.find(h => h.textContent.includes('Romanticize Your Desk'));
    if (h2) {
      const section = h2.closest('section');
      if (section) {
        section.scrollIntoView({ behavior: 'instant', block: 'center' });
        return true;
      }
    }
    return false;
  });
  
  await new Promise(r => setTimeout(r, 800));
  
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/check-romanticize-desk-section.png' });
  console.log('Saved check-romanticize-desk-section.png, found:', sectionFound);
  
  await browser.close();
}
run();
