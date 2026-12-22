const fs = require('fs');
const path = require('path');

function searchDir(dir, patterns) {
  const files = fs.readdirSync(dir, { withFileTypes: true });
  for (const f of files) {
    const full = path.join(dir, f.name);
    if (f.isDirectory() && f.name !== 'node_modules' && f.name !== 'dist' && f.name !== '.git') {
      searchDir(full, patterns);
    } else if (f.isFile() && (f.name.endsWith('.tsx') || f.name.endsWith('.ts'))) {
      const content = fs.readFileSync(full, 'utf8');
      for (const p of patterns) {
        if (content.toLowerCase().includes(p.toLowerCase())) {
          console.log(`Found "${p}" in: ${full}`);
        }
      }
    }
  }
}

searchDir(path.join(__dirname, '..', 'src'), [
  'Journals by Style',
  'handcrafted editions',
  'Editions in View',
  'Crafts',
  'Archival Studio Standard'
]);
