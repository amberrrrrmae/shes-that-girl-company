const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

async function run() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9224',
    '--window-size=1400,950',
    '--user-data-dir=C:\\Users\\Angelie\\AppData\\Local\\Temp\\chrome-debug-profile-audit',
    'http://localhost:5173/'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  try {
    const res = await fetch('http://127.0.0.1:9224/json/list');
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

    // 1. Capture Landing Page Curated Collections section
    await send('Runtime.evaluate', {
      expression: `window.scrollTo({ top: 620, behavior: 'instant' });`
    });
    await new Promise(r => setTimeout(r, 1200));

    const shotCollections = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'check-landing-collections-drive-sync.png'), Buffer.from(shotCollections.data, 'base64'));
    console.log('Saved check-landing-collections-drive-sync.png');

    // 2. Navigate to Shop Page
    await send('Runtime.evaluate', {
      expression: `(() => {
        const links = Array.from(document.querySelectorAll('nav a, header a, button, a'));
        const shopLink = links.find(el => el.textContent && el.textContent.trim().toLowerCase() === 'shop');
        if (shopLink) shopLink.click();
      })()`
    });
    await new Promise(r => setTimeout(r, 1500));

    const shotShopTop = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'check-shop-drive-sync-top.png'), Buffer.from(shotShopTop.data, 'base64'));
    console.log('Saved check-shop-drive-sync-top.png');

    // 3. Filter by Notebook Charm Selection
    await send('Runtime.evaluate', {
      expression: `(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const charmChip = buttons.find(b => b.textContent && b.textContent.includes('Notebook Charm Selection'));
        if (charmChip) charmChip.click();
      })()`
    });
    await new Promise(r => setTimeout(r, 1000));

    const shotCharms = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'check-shop-charms-drive-sync.png'), Buffer.from(shotCharms.data, 'base64'));
    console.log('Saved check-shop-charms-drive-sync.png');

    ws.close();
  } catch (err) {
    console.error('Error in capture:', err);
  } finally {
    chrome.kill();
  }
}

run();
