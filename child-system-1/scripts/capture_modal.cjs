const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

async function run() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--window-size=1280,950',
    '--user-data-dir=C:\\Users\\Angelie\\AppData\\Local\\Temp\\chrome-debug-profile',
    'http://localhost:5173/'
  ]);

  // wait 2 seconds for chrome to start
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

    // Wait 2s for page to load
    await new Promise(r => setTimeout(r, 2000));

    // Click hero card to open Curator's Suggested Leather Books modal
    console.log('Clicking .pp-hero__card...');
    await send('Runtime.evaluate', {
      expression: `
        const card = document.querySelector('.pp-hero__card');
        if (card) { card.click(); true; } else { false; }
      `
    });

    await new Promise(r => setTimeout(r, 1000));

    // Capture screenshot of modal
    console.log('Capturing modal screenshot...');
    const modalShot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      path.join(artifactDir, 'curators-picks-modal-1280px.png'),
      Buffer.from(modalShot.data, 'base64')
    );
    console.log('Saved curators-picks-modal-1280px.png');

    // Close modal by clicking backdrop or close button
    await send('Runtime.evaluate', {
      expression: `
        const closeBtn = document.querySelector('button[aria-label=\"Close modal\"], button svg.lucide-x')?.closest('button');
        if (closeBtn) closeBtn.click();
      `
    });
    await new Promise(r => setTimeout(r, 500));

    // Navigate or click to Customer Login
    console.log('Navigating to login...');
    await send('Runtime.evaluate', {
      expression: `
        // Click account button or avatar
        const acc = document.querySelector('button[title*=\"Account\"], button:has(svg.lucide-user), button[aria-label*=\"Account\"]');
        if (acc) { acc.click(); true; } else {
          // Alternatively switch portal or trigger auth
          const portalBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Customer View') || b.textContent.includes('PORTAL:'));
          if (portalBtn) portalBtn.click();
        }
      `
    });

    await new Promise(r => setTimeout(r, 1000));

    // Capture login / account screenshot
    const loginShot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      path.join(artifactDir, 'customer-account-login-1280px.png'),
      Buffer.from(loginShot.data, 'base64')
    );
    console.log('Saved customer-account-login-1280px.png');

    ws.close();
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    chrome.kill();
  }
}

run();
