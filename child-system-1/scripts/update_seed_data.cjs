const fs = require('fs');
const path = require('path');

const seedDataPath = path.join(__dirname, '..', 'src', 'lib', 'seedData.ts');
let content = fs.readFileSync(seedDataPath, 'utf8');

const startMarker = '// Helper to generate products including Google Drive official catalogue\nexport function generateSeedProducts(): Product[] {';
const endMarker = 'return products;\n}';

const startIdx = content.indexOf(startMarker);
if (startIdx === -1) {
  throw new Error('Start marker not found');
}

const endIdx = content.indexOf(endMarker, startIdx);
if (endIdx === -1) {
  throw new Error('End marker not found');
}

const replacement = `// Helper to return products strictly and exclusively based on the official Google Drive catalogue (76 authentic products)
export function generateSeedProducts(): Product[] {
  return [...GOOGLE_DRIVE_PRODUCTS];
}`;

content = content.substring(0, startIdx) + replacement + content.substring(endIdx + endMarker.length);
fs.writeFileSync(seedDataPath, content, 'utf8');
console.log('seedData.ts updated successfully!');
