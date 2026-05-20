const fs = require('fs');
const path = require('path');

const dir = 'C:\\Users\\migue\\.gemini\\antigravity\\scratch\\trombiny-erp\\src';

function scan(directory) {
  const files = fs.readdirSync(directory);
  for (const file of files) {
    const fullPath = path.join(directory, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      scan(fullPath);
    } else if (file.endsWith('.js') || file.endsWith('.jsx')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (content.toLowerCase().includes('sincron') || content.toLowerCase().includes('sync')) {
        console.log(`MATCH: ${fullPath}`);
        // print lines
        const lines = content.split('\n');
        lines.forEach((line, idx) => {
          if (line.toLowerCase().includes('sincron') || line.toLowerCase().includes('sync')) {
            console.log(`  L${idx + 1}: ${line.trim()}`);
          }
        });
      }
    }
  }
}

scan(dir);
console.log('Fim da busca.');
