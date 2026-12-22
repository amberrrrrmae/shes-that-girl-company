const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function run() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--user-data-dir=C:\\Users\\Angelie\\AppData\\Local\\Temp\\chrome-circle-crop',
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

    const imgPath = path.join(__dirname, '..', 'public', 'brand', 'sogumi', 'sogumi-meadow-dream.jpg');
    const outPath = path.join(__dirname, '..', 'public', 'brand', 'sogumi', 'sogumi-circle.png');
    const imgData = fs.readFileSync(imgPath).toString('base64');

    // Create masked transparent circle
    const cropResult = await send('Runtime.evaluate', {
      expression: `new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          // Let's create an output canvas
          // Center of the hoop in the 736x736 image:
          // Center is approx (372, 388), radius is approx 240
          // Let's test a few radii and save
          const cx = 374;
          const cy = 388;
          const r = 246;
          
          const size = r * 2 + 20;
          const out = document.createElement('canvas');
          out.width = size;
          out.height = size;
          const ctx = out.getContext('2d');
          
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          
          ctx.drawImage(img, cx - r - 10, cy - r - 10, size, size, 0, 0, size, size);
          
          resolve(out.toDataURL('image/png'));
        };
        img.src = 'data:image/jpeg;base64,${imgData}';
      })`,
      awaitPromise: true,
      returnByValue: true
    });

    const dataUrl = cropResult.result.value;
    const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(outPath, Buffer.from(base64Data, 'base64'));
    console.log('Saved ' + outPath);

    ws.close();
  } catch (err) {
    console.error('Error:', err);
  } finally {
    chrome.kill();
  }
}

run();
