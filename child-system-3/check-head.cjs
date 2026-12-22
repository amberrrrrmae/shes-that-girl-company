const puppeteer = require('C:/Users/Angelie/.gemini/antigravity/scratch/shes-that-girl/node_modules/puppeteer-core');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function checkHead() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox']
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:3005', { waitUntil: 'networkidle2' });

  const icons = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('link[rel*="icon"]')).map(l => ({
      rel: l.getAttribute('rel'),
      href: l.getAttribute('href'),
      sizes: l.getAttribute('sizes')
    }));
  });

  console.log('Detected icon links in head:', JSON.stringify(icons, null, 2));
  await browser.close();
}
checkHead();
