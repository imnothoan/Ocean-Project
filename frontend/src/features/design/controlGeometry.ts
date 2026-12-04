export type Box = [number, number, number, number];
export type ControlLayer = {
  node: string;
  box: Box;
  role: 'shape' | 'copy' | 'link';
  target?: string;
  text?: string;
  align?: string;
  font?: number;
};
const contains = (outer: Box, inner: Box) =>
  inner[0] >= outer[0] - 0.6 &&
  inner[1] >= outer[1] - 0.6 &&
  inner[0] + inner[2] <= outer[0] + outer[2] + 0.6 &&
  inner[1] + inner[3] <= outer[1] + outer[3] + 0.6;

// A Figma text node often bounds the original word, while the adjacent card has room for a longer value.
export function textSlots(
  layers: ControlLayer[],
  width: number,
  labels: Record<string, string>,
  centered = new Set<string>(),
) {
  const slots: Record<string, Box> = {};
  const shapes = layers.filter((l) => l.role === 'shape');
  for (const label of layers) {
    if (label.role !== 'copy') continue;
    const [x, y, w, h] = label.box;
    const plate = shapes
      .filter((s) => s.box[2] >= w + 3 && s.box[3] >= h && contains(s.box, label.box))
      .sort((a, b) => a.box[2] * a.box[3] - b.box[2] * b.box[3])[0]?.box;
    const longer = labels[label.node] !== undefined && labels[label.node] !== label.text;
    const room = longer || label.font !== undefined ? width : 3;
    const inset = plate ? Math.min(7, Math.max(1, (plate[2] - w) / 6)) : 4;
    let left = Math.max(plate ? plate[0] + inset : 0, x - room);
    let right = Math.min(plate ? plate[0] + plate[2] - inset : width, x + w + room);
    for (const peer of layers) {
      if (peer.node === label.node || contains(peer.box, label.box)) continue;
      const [px, py, pw, ph] = peer.box;
      if (Math.min(y + h, py + ph) - Math.max(y, py) < Math.min(h, ph) * 0.4) continue;
      if (px + pw <= x + 0.6) left = Math.max(left, px + pw + 2);
      if (px >= x + w - 0.6) right = Math.min(right, px - 2);
    }
    left = Math.min(x, left);
    right = Math.max(x + w, right);
    // Figma often positions the English word by hand inside a centred chip.
    // Let a translation use both margins of that chip, leaving room for neighbouring icons.
    const centeredOnPlate =
      longer &&
      plate &&
      plate[3] <= h + 32 &&
      Math.abs(x + w / 2 - (plate[0] + plate[2] / 2)) <= 9 &&
      !layers.some(
        (peer) =>
          peer.node !== label.node &&
          peer.role !== 'link' &&
          contains(plate, peer.box) &&
          !contains(peer.box, label.box) &&
          Math.min(y + h, peer.box[1] + peer.box[3]) - Math.max(y, peer.box[1]) > h / 2,
      );
    if (centeredOnPlate) {
      centered.add(label.node);
      slots[label.node] = [plate[0] + 2, y, plate[2] - 4, h];
    } else if (label.align === 'center') {
      const extra = Math.min(x - left, right - x - w);
      slots[label.node] = [x - extra, y, w + 2 * extra, h];
    } else if (label.align === 'right') slots[label.node] = [left, y, x + w - left, h];
    else slots[label.node] = [x, y, right - x, h];
    if (longer || (label.font ?? Infinity) <= 16) {
      const slot = slots[label.node];
      let bottom = Math.min(y + h + 28, plate ? plate[1] + plate[3] - 2 : Infinity);
      for (const peer of layers) {
        if (peer.role === 'link' || peer.node === label.node) continue;
        const [px, py, pw] = peer.box;
        if (py < y + h - 1 || px >= slot[0] + slot[2] || px + pw <= slot[0]) continue;
        bottom = Math.min(bottom, py - 2);
      }
      if (bottom - (y + h) >= 14) slot[3] = bottom - y;
    }
  }
  return slots;
}

export function controlGeometry(
  layers: ControlLayer[],
  actions: Record<string, () => void>,
  fields: Set<string>,
) {
  const inputs: Record<string, Box> = {};
  const backgrounds: { node: string; box: Box; content: ControlLayer }[] = [];
  const targets = layers.filter(
    (layer) => layer.role === 'link' || fields.has(layer.node) || actions[layer.node],
  );
  const shapes = layers.filter(
    (layer) => layer.role === 'shape' && layer.box[2] >= 30 && layer.box[3] >= 22 && layer.box[3] <= 175,
  );
  for (const field of targets.filter((layer) => fields.has(layer.node))) {
    // Only borrow a single control's plate. A multi-field form shares a larger card.
    const candidates = shapes.filter(
      (layer) =>
        contains(layer.box, field.box) &&
        layer.box[2] > field.box[2] &&
        !targets.some((other) => other.node !== field.node && contains(layer.box, other.box)),
    );
    candidates.sort((a, b) => a.box[2] * a.box[3] - b.box[2] * b.box[3]);
    if (candidates[0]) inputs[field.node] = candidates[0].box;
  }
  for (const shape of shapes) {
    if (shape.box[3] > 60 || actions[shape.node] || targets.some((layer) => layer.node === shape.node))
      continue;
    const inside = targets.filter((layer) => contains(shape.box, layer.box));
    if (inside.length === 1 && !fields.has(inside[0].node))
      backgrounds.push({ node: shape.node, box: shape.box, content: inside[0] });
  }
  const sharedActions: { plate: string; copy: ControlLayer }[] = [];
  for (const copy of targets) {
    if (copy.role !== 'copy' || fields.has(copy.node) || !actions[copy.node]) continue;
    const plate = shapes.find(shape =>
      shape.node !== copy.node && actions[shape.node] === actions[copy.node] && contains(shape.box, copy.box),
    );
    if (plate) sharedActions.push({ plate: plate.node, copy });
  }
  return { inputs, backgrounds, sharedActions };
}

// Fixed Figma frames place text in boxes, so reserve the scaled line height in those same boxes.
export function phoneTextMetrics(font: number, originalLine: number, scale: number, systemScale: number, field: boolean) {
  const preference = Math.min(1.45, Math.max(1, systemScale || 1));
  const size = Math.max(field ? 16 : 14, font * scale) * preference;
  return { size, line: Math.ceil(Math.max(originalLine * scale * preference, size * 1.18)) };
}
