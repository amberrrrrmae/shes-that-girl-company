const fs = require('fs');
const path = require('path');

const files = ['index-KrzaJRw8.js', 'routes-CW6UkUQp.js', 'root-DLTE-HSj.js', 'assets-zkfqfaSe.js', 'StampButton-BC1XZRln.js', 'ProductCard-CncaXWSH.js', 'Marquee-D1wcfBiB.js', 'SiteFooter-CO1ueoFb.js'];

files.forEach(f => {
  const p = path.join(__dirname, 'base44-dump', f);
  if (!fs.existsSync(p)) return;
  const content = fs.readFileSync(p, 'utf8');
  const matches = [];
  const re = /["'](?:\.\/|\/assets\/)([a-zA-Z0-9_\-\.]+\.js)["']/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    matches.push(m[1]);
  }
  console.log(f, 'imports:', [...new Set(matches)]);
});
