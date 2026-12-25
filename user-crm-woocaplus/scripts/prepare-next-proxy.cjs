const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const hasProxy = ['src/proxy.ts', 'src/proxy.js'].some((file) => fs.existsSync(path.join(root, file)));

if (hasProxy) {
  for (const file of ['src/middleware.ts', 'src/middleware.js', 'src/src/middleware.ts', 'src/src/middleware.js']) {
    const target = path.join(root, file);
    if (fs.existsSync(target)) {
      fs.rmSync(target, { force: true });
      console.log(`Removed stale Next middleware: ${file}`);
    }
  }
}
