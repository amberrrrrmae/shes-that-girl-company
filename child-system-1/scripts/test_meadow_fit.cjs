const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function run() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--user-data-dir=C:\\Users\\Angelie\\AppData\\Local\\Temp\\chrome-align-test',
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

    const bgPath = path.join(__dirname, '..', 'public', 'brand', 'sogumi', 'sogumi-meadow-backdrop.jpg');
    const circlePath = path.join(__dirname, '..', 'public', 'brand', 'sogumi', 'sogumi-exact-circle.png');
    const bgData = fs.readFileSync(bgPath).toString('base64');
    const circleData = fs.readFileSync(circlePath).toString('base64');

    // Test compositing in a 320x380 container (the exact dimensions of the left column)
    const testResult = await send('Runtime.evaluate', {
      expression: `new Promise((resolve) => {
        const bg = new Image();
        const circle = new Image();
        let loaded = 0;
        function onL() {
          loaded++;
          if (loaded === 2) {
            // Container 320x380
            const canvas = document.createElement('canvas');
            canvas.width = 320;
            canvas.height = 380;
            const ctx = canvas.getContext('2d');

            // Draw bg with cover logic
            // bg is 1024x1024 (aspect 1). Container is 320x380 (aspect 0.842).
            // Cover means scale = 380 / 1024 = 0.371.
            // Width drawn = 1024 * 0.371 = 380. Height = 380.
            // Centered horizontally: x = (320 - 380)/2 = -30.
            const scale = 380 / 1024;
            const bgW = 1024 * scale;
            const bgH = 1024 * scale;
            const bgX = (320 - bgW) / 2;
            const bgY = (380 - bgH) / 2;
            ctx.drawImage(bg, bgX, bgY, bgW, bgH);

            // In bg coordinates, circle center is at (519.5, 520), radius 340.25 (diameter 680.5)
            // On canvas:
            const circleDiameter = 680.5 * scale;
            const circleX = bgX + (519.5 * scale) - (circleDiameter / 2);
            const circleY = bgY + (520 * scale) - (circleDiameter / 2);

            ctx.drawImage(circle, circleX, circleY, circleDiameter, circleDiameter);

            resolve({
              scale,
              circleDiameter,
              circleX,
              circleY,
              dataUrl: canvas.toDataURL('image/png')
            });
          }
        }
        bg.onload = onL;
        circle.onload = onL;
        bg.src = 'data:image/jpeg;base64,${bgData}';
        circle.src = 'data:image/png;base64,${circleData}';
      })`,
      awaitPromise: true,
      returnByValue: true
    });

    const info = testResult.result.value;
    console.log('Compositing info:', {
      circleDiameter: info.circleDiameter,
      circleX: info.circleX,
      circleY: info.circleY
    });

    const base64Data = info.dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync('C:/Users/Angelie/.gemini/antigravity/brain/01292456-9558-4bb8-8666-9b93db84f910/verify-perfect-meadow-fit.png', Buffer.from(base64Data, 'base64'));
    console.log('Saved verify-perfect-meadow-fit.png');

    ws.close();
  } catch (err) {
    console.error('Error:', err);
  } finally {
    chrome.kill();
  }
}

run();
