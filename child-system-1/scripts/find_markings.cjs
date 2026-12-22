const puppeteer = require('puppeteer-core');
const fs = require('fs');

async function run() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  
  const imgData = fs.readFileSync('C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/.user_uploaded/media_1795702488509_8212de95.jpg').toString('base64');
  
  await page.setContent(`
    <canvas id="c"></canvas>
    <script>
      const img = new Image();
      img.src = 'data:image/jpeg;base64,${imgData}';
      img.onload = () => {
        const c = document.getElementById('c');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, img.width, img.height).data;
        
        const darks = [];
        for (let y = 150; y < 300; y++) {
          for (let x = 0; x < img.width; x++) {
            const idx = (y * img.width + x) * 4;
            const r = data[idx], g = data[idx+1], b = data[idx+2];
            if (r < 15 && g < 15 && b < 15) {
              darks.push({x, y});
            }
          }
        }
        const minX = Math.min(...darks.map(p => p.x));
        const maxX = Math.max(...darks.map(p => p.x));
        const minY = Math.min(...darks.map(p => p.y));
        const maxY = Math.max(...darks.map(p => p.y));
        console.log('Marker box around Y=200:', JSON.stringify({ minX, maxX, minY, maxY, count: darks.length }));
      };
    </script>
  `);
  
  await new Promise(r => setTimeout(r, 2000));
  await browser.close();
}
run();
