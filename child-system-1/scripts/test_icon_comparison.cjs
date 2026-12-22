const puppeteer = require('puppeteer-core');
const path = require('path');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

async function run() {
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 200 });

  await page.setContent(`
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { background: #FEF5EE; font-family: sans-serif; display: flex; flex-direction: column; gap: 20px; padding: 20px; }
        .row { display: flex; align-items: center; gap: 20px; }
        .icon-btn { width: 44px; height: 44px; border-radius: 9999px; display: grid; place-items: center; border: none; background: transparent; }
        .bag-btn { width: 44px; height: 44px; border-radius: 9999px; display: grid; place-items: center; background: #5E0A0A; color: #FEF5EE; }
      </style>
    </head>
    <body>
      <div class="row">
        <span>Option A (Filled User icon fill="#5E0A0A"):</span>
        <svg class="icon-btn" width="20" height="20" viewBox="0 0 24 24" fill="#5E0A0A" stroke="#5E0A0A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
        </svg>
        <span>Heart:</span>
        <svg class="icon-btn" width="20" height="20" viewBox="0 0 24 24" fill="#5E0A0A" stroke="#5E0A0A" stroke-width="2">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
        </svg>
        <span>Bag:</span>
        <div class="bag-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FEF5EE" stroke-width="2">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>
          </svg>
        </div>
      </div>

      <div class="row">
        <span>Option B (Solid Circle Button like Bag):</span>
        <div class="bag-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FEF5EE" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
          </svg>
        </div>
        <span>Heart:</span>
        <svg class="icon-btn" width="20" height="20" viewBox="0 0 24 24" fill="#5E0A0A" stroke="#5E0A0A" stroke-width="2">
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
        </svg>
        <span>Bag:</span>
        <div class="bag-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FEF5EE" stroke-width="2">
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>
          </svg>
        </div>
      </div>
    </body>
    </html>
  `);

  await page.screenshot({ path: path.join(artifactDir, 'test-icon-comparison.png'), fullPage: true });
  await browser.close();
}

run().catch(console.error);
