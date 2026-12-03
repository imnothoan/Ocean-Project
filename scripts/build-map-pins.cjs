// Regenerate the native marker images after editing the exported Figma artwork.
const fs = require('node:fs');
const path = require('node:path');
const { Resvg } = require('@resvg/resvg-js');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'assets/map-pins');
fs.mkdirSync(output, { recursive: true });
function vector(asset) {
  const file = path.join(root, 'assets/figma/mobile', asset + '.svg');
  return fs.readFileSync(file, 'utf8').trim();
}
function layer(asset, x, y, width, height) {
  return vector(asset).replace(/<svg[^>]+viewBox=/, `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox=`);
}
// Frame 403:2759 places a 12 × 14 centre at (4, 3) inside the 20 × 28 pin.
const shell = vector('03afd');
const centre = layer('2a782', 4, 3, 12, 14);
const cup = layer('56d07', 6.6, 6.25, 6.8, 7.5);
const turtle = layer('2555a', 4.25, 4.25, 11.5, 11.5);
const inks = { low: '#FEC968', moderate: '#FD7B59', urgent: '#B53636', reported: '#E15B5B' };
const pins = { observation: ['#356C98', ''], wildlife: ['#356C98', turtle], event: [inks.low, ''], cleaned: ['#178B72', ''] };
for (const [tone, ink] of Object.entries(inks)) {
  pins[tone] = [ink, cup];
  pins[tone + 'Wildlife'] = [ink, turtle];
}
for (const [name, [ink, glyph]] of Object.entries(pins)) {
  const svg = shell.replace('#FD7B59', ink).replace('</svg>', centre + glyph + '</svg>');
  for (const scale of [1, 2, 3]) {
    const filename = name + (scale > 1 ? `@${scale}x` : '') + '.png';
    const raster = new Resvg(svg, { fitTo: { mode: 'zoom', value: scale } });
    fs.writeFileSync(path.join(output, filename), raster.render().asPng());
  }
}
