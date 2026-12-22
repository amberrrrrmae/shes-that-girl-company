const puppeteer = require('puppeteer-core');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function run() {
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle0' });

  const iconStyles = await page.evaluate(() => {
    const header = document.querySelector('header');
    const buttons = Array.from(header.querySelectorAll('button'));
    
    return buttons.map(b => {
      const svg = b.querySelector('svg');
      if (!svg) return null;
      const bStyle = window.getComputedStyle(b);
      const sStyle = window.getComputedStyle(svg);
      return {
        label: b.getAttribute('aria-label') || b.textContent.trim(),
        btnColor: bStyle.color,
        btnBg: bStyle.backgroundColor,
        svgStroke: sStyle.stroke,
        svgFill: sStyle.fill,
        svgColor: sStyle.color,
        className: svg.getAttribute('class'),
        btnClass: b.getAttribute('class')
      };
    }).filter(Boolean);
  });

  console.log('Icon computed styles:', JSON.stringify(iconStyles, null, 2));
  await browser.close();
}

run().catch(console.error);
