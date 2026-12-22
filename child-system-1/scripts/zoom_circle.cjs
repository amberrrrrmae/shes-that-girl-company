const puppeteer = require('puppeteer-core');
const fs = require('fs');

async function run() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 800 });
  
  const imgData = fs.readFileSync('C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/.user_uploaded/media_1795702488509_8212de95.jpg').toString('base64');
  
  await page.setContent(`
    <html>
      <body style="margin:0; background:#fff; display:flex; justify-content:center; align-items:center;">
        <div style="width: 800px; height: 500px; overflow: hidden; position: relative; border: 2px solid red;">
          <img src="data:image/jpeg;base64,${imgData}" style="position: absolute; left: -600px; top: -150px; transform: scale(2.0); transform-origin: 600px 150px;" />
        </div>
      </body>
    </html>
  `);
  
  await page.screenshot({ path: 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/zoom_circle.png' });
  await browser.close();
  console.log('Saved zoom_circle.png');
}
run();
