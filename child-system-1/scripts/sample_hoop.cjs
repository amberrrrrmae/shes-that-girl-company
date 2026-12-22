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

    const sample = await send('Runtime.evaluate', {
      expression: `new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 1024;
          canvas.height = 1024;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, 1024, 1024).data;

          // Sample along X=512 from Y=100 to 250
          const samples = [];
          for (let y = 140; y <= 220; y += 5) {
            const idx = (y * 1024 + 512) * 4;
            samples.push({ y, r: data[idx], g: data[idx+1], b: data[idx+2] });
          }
          resolve(samples);
        };
        img.src = 'data:image/jpeg;base64,${imgData}';
      })`,
      awaitPromise: true,
      returnByValue: true
    });

    console.log('Samples at center X=512:', sample.result.value);
    ws.close();
  } catch (err) {
    console.error('Error:', err);
  } finally {
    chrome.kill();
  }
}

run();
