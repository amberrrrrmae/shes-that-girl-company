const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

async function run() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9223',
    '--window-size=1400,900',
    '--user-data-dir=C:\\Users\\Angelie\\AppData\\Local\\Temp\\chrome-debug-profile-shop',
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const res = await fetch('http://127.0.0.1:9223/json/list');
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

    // Wait 2s for page load
    await new Promise(r => setTimeout(r, 2000));

    // Navigate to Shop page: find nav link with text 'Shop'
    await send('Runtime.evaluate', {
      expression: `(() => {
        const links = Array.from(document.querySelectorAll('nav a, header a, button, a'));
        const shopLink = links.find(el => el.textContent && el.textContent.trim().toLowerCase() === 'shop');
        if (shopLink) shopLink.click();
      })()`
    });

    await new Promise(r => setTimeout(r, 1500));

    // Capture top view of Shop page
    const shotTop = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'check-shop-page-top.png'), Buffer.from(shotTop.data, 'base64'));
    console.log('Saved check-shop-page-top.png');

    // Scroll down 650px to demonstrate sticky sidebar following the scroll
    await send('Runtime.evaluate', {
      expression: `window.scrollTo({ top: 650, behavior: 'instant' });`
    });

    await new Promise(r => setTimeout(r, 1000));

    // Capture screenshot with sticky sidebar active
    const shot1 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'check-shop-sidebar-sticky.png'), Buffer.from(shot1.data, 'base64'));
    console.log('Saved check-shop-sidebar-sticky.png');

    // Click "Hide Filters" button
    await send('Runtime.evaluate', {
      expression: `(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const hideBtn = btns.find(b => b.textContent && b.textContent.includes('Hide Filters'));
        if (hideBtn) hideBtn.click();
      })()`
    });

    await new Promise(r => setTimeout(r, 1000));

    // Capture screenshot with collapsed sidebar & 4-column grid
    const shot2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'check-shop-sidebar-collapsed.png'), Buffer.from(shot2.data, 'base64'));
    console.log('Saved check-shop-sidebar-collapsed.png');

    ws.close();
  } catch (err) {
    console.error('Error in capture:', err);
  } finally {
    chrome.kill();
  }
}

run();
