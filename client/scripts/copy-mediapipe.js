// copies the mediapipe wasm files into public
const fs = require('fs');
const path = require('path');

const source = path.join(__dirname, '..', 'node_modules', '@mediapipe', 'tasks-vision', 'wasm');
const target = path.join(__dirname, '..', 'public', 'mediapipe-wasm');

fs.mkdirSync(target, { recursive: true });
for (const file of fs.readdirSync(source)) {
  fs.copyFileSync(path.join(source, file), path.join(target, file));
}
console.log('mediapipe wasm copied to public/mediapipe-wasm');
