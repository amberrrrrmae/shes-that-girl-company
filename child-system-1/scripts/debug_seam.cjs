const puppeteer = require('puppeteer-core');

async function run() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 900 });
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1000));
  
  // Find the exact bounding box of the CloudTransition between customizer and the scribe
  const seamInfo = await page.evaluate(() => {
    const transitions = Array.from(document.querySelectorAll('div[class*="z-25"]'));
    return transitions.map(t => {
      const rect = t.getBoundingClientRect();
      return { y: rect.top + window.scrollY, height: rect.height };
    });
  });
  console.log('Transitions:', seamInfo);
  
  // Scroll right onto the seam between section 4 and section 5
  if (seamInfo.length > 1) {
    await page.evaluate((y) => {
      window.scrollTo(0, y - 250);
    }, seamInfo[1].y);
    await new Promise(r => setTimeout(r, 800));
    await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/check-seam-zoom.png' });
    console.log('Saved check-seam-zoom.png');
  }
  
  await browser.close();
}
run();
