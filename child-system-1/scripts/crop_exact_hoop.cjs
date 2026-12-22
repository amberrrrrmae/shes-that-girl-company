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

    const exactBounds = await send('Runtime.evaluate', {
      expression: `new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 1024;
          canvas.height = 1024;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, 1024, 1024).data;

          // Helper to check if pixel is checkerboard
          // Checkerboard pixels have |r-g| < 12 and |g-b| < 12 and |r-b| < 12
          function isChecker(x, y) {
            const idx = (y * 1024 + x) * 4;
            const r = data[idx];
            const g = data[idx+1];
            const b = data[idx+2];
            return Math.abs(r - g) < 14 && Math.abs(g - b) < 14 && Math.abs(r - b) < 14 && (r > 160);
          }

          let top = 0;
          for (let y = 100; y < 512; y++) {
            if (!isChecker(512, y)) { top = y; break; }
          }

          let bottom = 1024;
          for (let y = 920; y > 512; y--) {
            if (!isChecker(512, y)) { bottom = y; break; }
          }

          let left = 0;
          for (let x = 100; x < 512; x++) {
            if (!isChecker(x, 512)) { left = x; break; }
          }

          let right = 1024;
          for (let x = 920; x > 512; x--) {
            if (!isChecker(x, 512)) { right = x; break; }
          }

          const cx = (left + right) / 2;
          const cy = (top + bottom) / 2;
          const r = ((right - left) + (bottom - top)) / 4;

          resolve({ top, bottom, left, right, cx, cy, r });
        };
        img.src = 'data:image/jpeg;base64,${imgData}';
      })`,
      awaitPromise: true,
      returnByValue: true
    });

    console.log('Exact hoop bounds:', exactBounds.result.value);

    // Now crop to exact transparent circle PNG
    const crop = await send('Runtime.evaluate', {
      expression: `(() => {
        const { cx, cy, r } = ${JSON.stringify(exactBounds.result.value)};
        const img = new Image();
        img.src = 'data:image/jpeg;base64,${imgData}';

        // Trim 1.2px inside to completely remove any checkerboard fringe
        const radius = r - 1.2;
        const size = Math.ceil(radius * 2);

        const out = document.createElement('canvas');
        out.width = size;
        out.height = size;
        const ctx = out.getContext('2d');

        ctx.beginPath();
        ctx.arc(size / 2, size / 2, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        ctx.drawImage(img, cx - radius, cy - radius, size, size, 0, 0, size, size);

        return out.toDataURL('image/png');
      })()`,
      returnByValue: true
    });

    const dataUrl = crop.result.value;
    const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
    
    const targetPath = path.join(__dirname, '..', 'public', 'brand', 'sogumi', 'sogumi-exact-circle.png');
    fs.writeFileSync(targetPath, Buffer.from(base64Data, 'base64'));
    console.log('Saved target:', targetPath);

    const artifactPath = 'C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/verify-exact-sogumi-user-circle.png';
    fs.writeFileSync(artifactPath, Buffer.from(base64Data, 'base64'));
    console.log('Saved artifact:', artifactPath);

    ws.close();
  } catch (err) {
    console.error('Error:', err);
  } finally {
    chrome.kill();
  }
}

run();
