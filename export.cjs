const fs = require('fs');
const path = require('path');
const out = 'Site Trombiny 20.05.26 - versão 1.md';
if (fs.existsSync(out)) fs.unlinkSync(out);
const exts = ['.js', '.jsx', '.css', '.html'];
function walk(dir) {
  if (dir.includes('node_modules') || dir.includes('dist')) return;
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (exts.includes(path.extname(p))) {
      const ext = path.extname(p).slice(1);
      fs.appendFileSync(out, '\n```' + ext + '\n// File: ' + p + '\n' + fs.readFileSync(p, 'utf8') + '\n```\n');
    }
  }
}
walk('src');
if (fs.existsSync('index.html')) {
  fs.appendFileSync(out, '\n```html\n// File: index.html\n' + fs.readFileSync('index.html', 'utf8') + '\n```\n');
}
if (fs.existsSync('package.json')) {
  fs.appendFileSync(out, '\n```json\n// File: package.json\n' + fs.readFileSync('package.json', 'utf8') + '\n```\n');
}
console.log('Done');
