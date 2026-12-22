const puppeteer = require('puppeteer-core');
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function run() {
  const browser = await puppeteer.launch({ executablePath: edgePath, headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  const imgPath = 'file:///C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/.user_uploaded/media_1795880947183_9ac896c2.png';
  await page.goto(imgPath);

  const analysis = await page.evaluate(() => {
    const img = document.querySelector('img');
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    const w = canvas.width;
    const h = canvas.height;
    const data = ctx.getImageData(0, 0, w, h).data;

    function getPixel(x, y) {
      const idx = (y * w + x) * 4;
      return { r: data[idx], g: data[idx+1], b: data[idx+2] };
    }

    // Scan the rightmost 25% of the image (x from w*0.75 to w)
    // Find clusters of non-background pixels (background is cream ~ 254, 245, 238)
    const iconRegions = [];
    for (let x = Math.floor(w * 0.8); x < w - 20; x += 5) {
      for (let y = Math.floor(h * 0.3); y < Math.floor(h * 0.7); y += 5) {
        const p = getPixel(x, y);
        // If not cream and not black annotation
        if (p.r < 200 && p.g < 100 && p.b < 100) {
          iconRegions.push({ x, y, hex: '#' + p.r.toString(16).padStart(2,'0') + p.g.toString(16).padStart(2,'0') + p.b.toString(16).padStart(2,'0') });
        }
      }
    }

    return {
      w, h,
      samples: iconRegions.slice(0, 20)
    };
  });

  console.log('Analysis:', JSON.stringify(analysis, null, 2));
  await browser.close();
}

run().catch(console.error);
