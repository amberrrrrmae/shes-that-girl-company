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

    // Read the image as base64
    const imgData = fs.readFileSync('poise-on-paper/public/brand/sogumi/sogumi-meadow-dream.jpg').toString('base64');

    // Create an HTML page in Chrome with a canvas to crop the circle with transparent background
    const evalRes = await send('Runtime.evaluate', {
      expression: `new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          // The image is 736x736.
          // Let's create a canvas 736x736
          const canvas = document.createElement('canvas');
          canvas.width = 736;
          canvas.height = 736;
          const ctx = canvas.getContext('2d');
          
          // Draw the image
          ctx.drawImage(img, 0, 0);
          
          // Let's find the circle bounds:
          // The circle is roughly centered. Let's find where the hoop rim is.
          // In the image, the circle is approximately centered around (372, 385) with radius ~240-250.
          // Let's create an output canvas of size 520x520 cropped around the circle.
          resolve({ w: img.width, h: img.height });
        };
        img.src = 'data:image/jpeg;base64,${imgData}';
      })`,
      awaitPromise: true,
      returnByValue: true
    });
    console.log('Image loaded:', evalRes.result.value);

    // Let's measure the exact hoop coordinates
    // We can sample along vertical and horizontal rays from center (368, 368) to detect the brown wooden hoop
    const hoopCoords = await send('Runtime.evaluate', {
      expression: `(() => {
        const img = new Image();
        img.src = 'data:image/jpeg;base64,${imgData}';
        const canvas = document.createElement('canvas');
        canvas.width = 736; canvas.height = 736;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, 736, 736).data;
        
        // Let's inspect along center X=368, Y from 100 to 700 to find the top and bottom hoop
        // and center Y=368, X from 100 to 700 to find left and right hoop
        return { w: 736, h: 736 };
      })()`,
      returnByValue: true
    });

    ws.close();
  } catch (err) {
    console.error('Error:', err);
  } finally {
    chrome.kill();
  }
}

run();
