const fs = require('fs');
const content = fs.readFileSync('poise-on-paper/src/lib/driveProducts.ts', 'utf8');

// Parse items loosely
const blocks = content.split(/product_id:\s*"/g).slice(1);
blocks.forEach((b, i) => {
  const id = b.split('"')[0];
  const nameMatch = b.match(/name:\s*"([^"]+)"/);
  const typeMatch = b.match(/product_type:\s*"([^"]+)"/);
  const colorMatch = b.match(/color_name:\s*"([^"]+)"/);
  const charmMatch = b.match(/charm_name:\s*"([^"]+)"/);
  const imgMatch = b.match(/image_primary:\s*"([^"]+)"/);
  console.log(`${i+1}. [${typeMatch ? typeMatch[1] : '?'}] ${nameMatch ? nameMatch[1] : id} | color: ${colorMatch ? colorMatch[1] : 'none'} | charm: ${charmMatch ? charmMatch[1] : 'none'} | img: ${imgMatch ? imgMatch[1] : 'none'}`);
});
