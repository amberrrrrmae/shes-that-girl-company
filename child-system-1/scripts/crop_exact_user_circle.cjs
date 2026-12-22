const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function run() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--user-data-dir=C:\\Users\\Angelie\\AppData\\Local\\Temp\\chrome-sogumi-measure',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const res = await fetch('http://127.0.0.1:9222/json/list');
    const tabs = await res.json();
    const pageTab = tabs.find(t => t.type === 'page');
    if (!pageTab) throw new Error('No page tab found');

    const ws = new WebSocket(pageTab.webSocketDebuggerUrl);
    let id = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const msgId = id++;
        const handler = (evt) => {
          const data = JSON.parse(evt.data);
          if (data.id === msgId) {
            ws.removeEventListener('message', handler);
            resolve(data.result);
          }
        };
        ws.addEventListener('message', handler);
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });
    }

    await new Promise(r => { ws.onopen = r; });

    const userImgPath = 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/.user_uploaded/media_1795871081010_e49b6efe.jpg';
    const imgData = fs.readFileSync(userImgPath).toString('base64');

    // Load image and find the outer edge of the wooden hoop
    const measureRes = await send('Runtime.evaluate', {
      expression: `new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 1024;
          canvas.height = 1024;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, 1024, 1024).data;

          // Helper to check if pixel is part of the checkerboard (greyscale: r approx g approx b, and values either ~255 or ~204)
          function isCheckerboard(x, y) {
            const idx = (y * 1024 + x) * 4;
            const r = data[idx];
            const g = data[idx+1];
            const b = data[idx+2];
            // checkerboard is neutral grey / white
            const isGrey = Math.abs(r - g) < 15 && Math.abs(g - b) < 15 && Math.abs(r - b) < 15;
            // Either light square (~255) or grey square (~204)
            return isGrey && (r > 190);
          }

          // Let's find top, bottom, left, right edges along center 512
          let top = 0;
          for (let y = 0; y < 512; y++) {
            if (!isCheckerboard(512, y)) { top = y; break; }
          }

          let bottom = 1024;
          for (let y = 1023; y >= 512; y--) {
            if (!isCheckerboard(512, y)) { bottom = y; break; }
          }

          let left = 0;
          for (let x = 0; x < 512; x++) {
            if (!isCheckerboard(x, 512)) { left = x; break; }
          }

          let right = 1024;
          for (let x = 1023; x >= 512; x--) {
            if (!isCheckerboard(x, 512)) { right = x; break; }
          }

          resolve({ top, bottom, left, right, cx: (left + right)/2, cy: (top + bottom)/2, rx: (right - left)/2, ry: (bottom - top)/2 });
        };
        img.src = 'data:image/jpeg;base64,${imgData}';
      })`,
      awaitPromise: true,
      returnByValue: true
    });

    console.log('Circle bounds:', measureRes.result.value);

    // Now let's crop with exact circle mask and transparent background
    const circleCrop = await send('Runtime.evaluate', {
      expression: `(() => {
        const bounds = ${JSON.stringify(measureRes.result.value)};
        const img = new Image();
        img.src = 'data:image/jpeg;base64,${imgData}';
        
        const cx = bounds.cx;
        const cy = bounds.cy;
        const r = Math.max(bounds.rx, bounds.ry) + 2; // slight margin to preserve the beautiful wooden rim
        const size = Math.ceil(r * 2);

        const out = document.createElement('canvas');
        out.width = size;
        out.height = size;
        const ctx = out.getContext('2d');

        // Circular clipping path
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        // Draw image aligned to circle center
        ctx.drawImage(img, cx - r, cy - r, size, size, 0, 0, size, size);

        return out.toDataURL('image/png');
      })()`,
      returnByValue: true
    });

    const dataUrl = circleCrop.result.value;
    const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
    const outPath = 'poise-on-paper/public/brand/sogumi/sogumi-exact-circle.png';
    fs.writeFileSync(outPath, Buffer.from(base64Data, 'base64'));
    console.log('Saved', outPath);

    const artifactPath = 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/verify-exact-sogumi-circle.png';
    fs.writeFileSync(artifactPath, Buffer.from(base64Data, 'base64'));
    console.log('Saved', artifactPath);

    ws.close();
  } catch (err) {
    console.error('Error:', err);
  } finally {
    chrome.kill();
  }
}

run();
