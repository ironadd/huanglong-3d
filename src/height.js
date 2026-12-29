export * from './math.js';
import { clamp, smooth, noise } from './math.js';
export function createHeight(buffer) {
  const data = new Int16Array(buffer),
    size = 1537;
  if (data.length !== size * size) throw Error('高程文件不完整');
  function raw(x, z) {
    const a = clamp(x / 24 + 768, 0, 1535.99999),
      b = clamp(z / 24 + 768, 0, 1535.99999);
    const i = a | 0,
      j = b | 0,
      p = j * size + i,
      u = a - i,
      v = b - j;
    return (
      0.25 *
      ((data[p] * (1 - u) + data[p + 1] * u) * (1 - v) +
        (data[p + size] * (1 - u) + data[p + size + 1] * u) * v)
    );
  }
  function height(x, z) {
    let h = raw(x, z);
    const basinInfo = basin(x, z);
    const rough =
      noise(x * 0.022, z * 0.027) * 4.76 +
      noise(x * 0.061, z * 0.074) * 1.64 +
      noise(x * 0.159, z * 0.16) * 0.43;
    h += rough;
    if (basinInfo) {
      const { y, gap } = basinInfo;
      const floor =
        y - 0.47 + rough * 0.031 + smooth(-3, 6, gap) * 1.47 + Math.max(0, gap - 6) * 0.108;
      h += (floor - h) * (1 - smooth(6, 90, gap));
    }
    for (const [a, b, c, w, d] of [
      [14, 55.14, -3, 36, 31],
      [4, 25, -301, 32, 26],
    ]) {
      const dist = Math.max(Math.abs(x - a) - w, Math.abs(z - c) - d);
      if (dist < 26) h += (b - 0.17 - h) * (1 - smooth(-0.5, 26, dist));
    }
    const q = near(x, z);
    if (q) {
      let top = q.y - 1.43;
      if (basinInfo?.gap < 4) top = Math.min(top, basinInfo.y - 1.4);
      const local = Math.max(q.y - 6, Math.min(h, top));
      h += (Math.min(local, top) - h) * (1 - smooth(3.3, 22, q.d - q.width));
    }
    for (const [a, b, c, w, d] of flats) {
      const dist = Math.max(Math.abs(x - a) - w, Math.abs(z - c) - d);
      if (dist < 18 && h > b - 1.7) h += (b - 1.7 - h) * (1 - smooth(0.73, 18, dist));
    }
    return h;
  }
  return { height, raw };
}
import { near, flats } from './route.js';
import { basin } from './watershed.js';
