const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const artifactDir = 'C:\\Users\\Angelie\\.gemini\\antigravity\\brain\\01292456-9558-4bb8-8666-9b93db84f910';

async function run() {
  const chrome = spawn(chromePath, [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--window-size=1280,680',
    '--user-data-dir=C:\\Users\\Angelie\\AppData\\Local\\Temp\\chrome-login-test',
    'http://localhost:5173/login'
  ]);

  await new Promise(r => setTimeout(r, 2200));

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
    await new Promise(r => setTimeout(r, 1500));

    // Check scrollbar & height
    const scrollInfo1 = await send('Runtime.evaluate', {
      expression: `JSON.stringify({
        scrollHeight: document.documentElement.scrollHeight,
        clientHeight: document.documentElement.clientHeight,
        hasScrollbar: document.documentElement.scrollHeight > document.documentElement.clientHeight,
        bodyScrollHeight: document.body.scrollHeight
      })`,
      returnByValue: true
    });
    console.log('Login Tab Scroll Info:', scrollInfo1.result.value);

    // Capture screenshot of login tab
    const snap1 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'verify-artist-storybook-login.png'), Buffer.from(snap1.data, 'base64'));
    console.log('Saved verify-artist-storybook-login.png');

    // Click Create Account tab
    await send('Runtime.evaluate', {
      expression: `(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const signupBtn = btns.find(b => b.textContent && b.textContent.includes('Create Account'));
        if (signupBtn) signupBtn.click();
      })()`
    });

    await new Promise(r => setTimeout(r, 800));

    // Check scrollbar on signup tab
    const scrollInfo2 = await send('Runtime.evaluate', {
      expression: `JSON.stringify({
        scrollHeight: document.documentElement.scrollHeight,
        clientHeight: document.documentElement.clientHeight,
        hasScrollbar: document.documentElement.scrollHeight > document.documentElement.clientHeight,
        bodyScrollHeight: document.body.scrollHeight
      })`,
      returnByValue: true
    });
    console.log('Signup Tab Scroll Info:', scrollInfo2.result.value);

    // Capture screenshot of signup tab
    const snap2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(artifactDir, 'verify-artist-storybook-signup.png'), Buffer.from(snap2.data, 'base64'));
    console.log('Saved verify-artist-storybook-signup.png');

    ws.close();
  } catch (err) {
    console.error('Error:', err);
  } finally {
    chrome.kill();
  }
}

run();
