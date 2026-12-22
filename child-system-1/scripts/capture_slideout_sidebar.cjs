const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

async function run() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9225',
    '--window-size=1400,900',
    '--user-data-dir=C:\\Users\\Angelie\\AppData\\Local\\Temp\\chrome-debug-profile-slideout',
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const res = await fetch('http://127.0.0.1:9225/json/list');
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
    await new Promise(r => setTimeout(r, 2000));

    // Navigate to Shop
    await send('Runtime.evaluate', {
      expression: `(() => {
        const links = Array.from(document.querySelectorAll('nav a, header a, button, a'));
        const shopLink = links.find(el => el.textContent && el.textContent.trim().toLowerCase() === 'shop');
        if (shopLink) shopLink.click();
      })()`
    });
    await new Promise(r => setTimeout(r, 1500));

    // Scroll down 650px to explore products
    await send('Runtime.evaluate', {
      expression: `window.scrollTo({ top: 650, behavior: 'instant' });`
    });
    await new Promise(r => setTimeout(r, 1000));

    // 1. Capture Disappeared State: full-width 4-column products with zero white space on the left!
    const shot1 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'check-shop-disappeared-state.png'), Buffer.from(shot1.data, 'base64'));
    console.log('Saved check-shop-disappeared-state.png');

    // 2. Click the left-edge bookmark tab to make the sidebar appear
    await send('Runtime.evaluate', {
      expression: `(() => {
        const trigger = document.querySelector('button[aria-label="Open Filter Sidebar"]') ||
                        Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Filters'));
        if (trigger) trigger.click();
      })()`
    });
    await new Promise(r => setTimeout(r, 1000));

    // Capture Appeared State: the slide-out drawer appears with rich refine options!
    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'check-shop-appeared-state.png'), Buffer.from(shot2.data, 'base64'));
    console.log('Saved check-shop-appeared-state.png');

    ws.close();
  } catch (err) {
    console.error('Error in capture:', err);
  } finally {
    chrome.kill();
  }
}

run();
