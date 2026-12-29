import { basin } from './watershed.js';
import { parts } from './route.js';
const marked = new Set();
for (const road of parts)
  for (const { x, z, dx, dz, run } of road.sections) {
    const n = Math.ceil(run / 16);
    for (let j = 0; j <= n; j++) {
      const u = x + (dx * j) / n,
        v = z + (dz * j) / n;
      for (const a of [-19, 0, 19])
        for (const b of [-19, 0, 19])
          marked.add(Math.floor((u + a) / 128) + Math.floor((v + b) / 128) * 1024);
    }
  }
export function gridStride(x, z) {
  if (marked.has(Math.floor(x / 128) + 1024 * Math.floor(z / 128))) return 2;
  const w = basin(x, z);
  if (w && Math.abs(w.gap) < 107) return 2;
  if (w) return 8;
  return Math.abs(x) < 2280 && z < 1500 && z > -3800
    ? 8
    : Math.abs(x) < 5200 && Math.abs(z) < 7100
      ? 32
      : 64;
}
