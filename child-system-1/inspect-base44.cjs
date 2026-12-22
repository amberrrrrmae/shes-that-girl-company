const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'base44-dump');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));

files.forEach(f => {
  const p = path.join(dir, f);
  const content = fs.readFileSync(p, 'utf8');
  const matches = [];
  const re = /["'](?:\.\/|\/assets\/)([a-zA-Z0-9_\-\.]+\.js)["']/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    matches.push(m[1]);
  }
  const unique = [...new Set(matches)];
  if (unique.length > 0) {
    console.log(f, 'imports:', unique);
  }
});
