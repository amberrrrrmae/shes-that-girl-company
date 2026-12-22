import fs from 'fs';
import path from 'path';

const base = 'C:/Users/Angelie/.gemini/antigravity/scratch/allure-beauty-edit/src';

function walk(dir, files = []) {
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    if (fs.statSync(full).isDirectory()) walk(full, files);
    else if (full.endsWith('.tsx')) files.push(full);
  }
  return files;
}

const files = walk(base);
let issues = 0;

for (const f of files) {
  const c = fs.readFileSync(f, 'utf8');
  const rel = path.relative(base, f);
  const hrefHash = (c.match(/href=["']#["']/g) || []).length;
  if (hrefHash) {
    console.log('href=#:', rel, hrefHash);
    issues += hrefHash;
  }

  const lines = c.split('\n');
  lines.forEach((line, idx) => {
    if (line.includes('<button')) {
      const chunk = lines.slice(idx, idx + 8).join(' ');
      if (!chunk.includes('onClick') && !chunk.includes('submit')) {
        console.log(`Button missing handler [${rel}:${idx + 1}]: ${chunk.slice(0, 120)}`);
        issues++;
      }
    }
    if (line.includes('to="#"') || line.includes("to='#'")) {
      console.log(`Link to=# [${rel}:${idx + 1}]`);
      issues++;
    }
  });
}

console.log('Audit complete. Issues found:', issues);
