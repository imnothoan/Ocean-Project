// Check the visible Figma shape, including its white centre, on a native map screenshot.
const { readFileSync } = require('node:fs');
const { PNG } = require('pngjs');

const file = process.argv[2];
const { data, width, height } = PNG.sync.read(readFileSync(file));
const blue = new Uint8Array(width * height);
for (let y = Math.round(height * 0.18); y < height * 0.58; y++) {
  for (let x = Math.round(width * 0.055); x < width * 0.94; x++) {
    const index = y * width + x;
    const i = index * 4;
    blue[index] = Math.abs(data[i] - 53) < 8 && Math.abs(data[i + 1] - 108) < 8 && Math.abs(data[i + 2] - 152) < 8;
  }
}
let pins = 0;
for (let start = 0; start < blue.length; start++) {
  if (!blue[start]) continue;
  const pixels = [start];
  blue[start] = 0;
  let left = width, right = 0, top = height, bottom = 0;
  for (let n = 0; n < pixels.length; n++) {
    const at = pixels[n], x = at % width, y = Math.floor(at / width);
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, y); bottom = Math.max(bottom, y);
    for (const next of [at - 1, at + 1, at - width, at + width]) {
      if (blue[next]) { blue[next] = 0; pixels.push(next); }
    }
  }
  const w = right - left + 1, h = bottom - top + 1;
  if (w < 9 || w > width * 0.14 || h / w < 1.2 || h / w > 1.65) continue;
  const tail = pixels.filter(i => Math.floor(i / width) > bottom - h * 0.18);
  if (!tail.length) continue;
  const xs = tail.map(i => i % width);
  if (Math.max(...xs) - Math.min(...xs) > w * 0.72) continue;
  const centerY = top + Math.round(h * 0.34);
  let white = 0;
  for (let x = left + Math.ceil(w * 0.27); x <= left + w * 0.73; x++) {
    const i = 4 * (centerY * width + x);
    if (Math.min(data[i], data[i + 1], data[i + 2]) > 235) white++;
  }
  if (white >= w * 0.15) pins++;
}
if (!pins) throw new Error(`No filled research pin with a tapered tip and white centre in ${file}`);
console.log(`${file}: ${pins} research pins match the Figma outline and centre.`);
