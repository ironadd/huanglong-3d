import * as T from 'three';
import { canopy, crownMaterial } from './canopy.js';
import { near, flats } from './route.js';
import { basin, axis } from './watershed.js';
import { noise, seedRandom } from './height.js';
import { levelAt } from './terrain.js';

export function addFlora(scene, height, views = [], site = null) {
  const ceil = new Map(),
    id = (x, z) => x + 8192 * z;
  const block = (x, y, z, w, h) => {
    for (let u = Math.floor((x - w) / 5); u <= Math.floor((x + w) / 5); u++)
      for (let v = Math.floor((z - w) / 5); v <= Math.floor((z + w) / 5); v++) {
        const key = id(u, v);
        ceil.set(key, Math.max(ceil.get(key) ?? -1000, y + h));
      }
  };
  if (site)
    site.flightCeiling = (x, z) => ceil.get(id(Math.floor(x / 5), Math.floor(z / 5))) ?? -1000;
  function vista(x, z, y, size) {
    for (const v of views) {
      const [X, Y, Z] = v.eye;
      if (Math.abs(x - X) > 95 || Math.abs(z - Z) > 95 || Y > y + size * 1.8 + 15) continue;
      const [a, b, c] = v.target,
        dx = a - X,
        dz = c - Z;
      const t = Math.min(1, Math.max(0, ((x - X) * dx + (z - Z) * dz) / (dx * dx + dz * dz || 1)));
      if (
        (x - X - t * dx) ** 2 + (z - Z - t * dz) ** 2 < (size * 0.49 + 3) ** 2 &&
        Y + t * (b - Y) < y + size * 1.15 + 3
      )
        return true;
    }
    return false;
  }
  const rand = seedRandom(912),
    map = new Map(),
    dummy = new T.Object3D();
  const bark = [0x263e2d, 0x304c2a, 0x1d3728, 0x414e20, 0x3a5a27];
  const fall = [
    0xa87a25, 0xc9a839, 0x9d621c, 0xbc9c31, 0xc77524, 0x768328, 0x94a337, 0x7b541d, 0x878025,
  ];
  const hardwood = canopy(1111),
    spruce = canopy(3446, true);
  const under = canopy(77);
  // Distant trees. Offset whorls with deep roots, shaded under each tier.
  function copse(needle) {
    const g = new T.BufferGeometry(),
      v = [],
      c = [],
      faces = [];
    function tuft(x, y, z, w, h, phase, segments = 4) {
      const base = v.length / 3;
      for (let i = 0; i < segments; i++) {
        const a = phase + (i * 2 * Math.PI) / segments;
        const j = 0.96 + 0.23 * Math.sin(3.84 * a + phase);
        v.push(x + w * j * Math.cos(a), y + 0.11 * h * Math.cos(a * 5.73), z + w * j * Math.sin(a));
        const t = 0.6 + 0.21 * Math.sin(phase + 3 * a);
        c.push(t, t * 1.03, t * 0.86);
        const l = base + i,
          r = base + ((i + 1) % segments);
        faces.push(l, base + segments, r, r, base + segments + 1, l);
      }
      v.push(x + 0.041 * w, y + h, z + 0.04 * w, x, y - 0.31 * h, z);
      c.push(1, 1, 0.9, 0.22, 0.24, 0.2);
    }
    tuft(0, 0.04, 0, 0.027, 0.53, 1.4, 3);
    if (needle) {
      for (let k = 0; k < 4; k++)
        tuft(0, 0.19 + k * 0.192, 0, 0.28 - 0.051 * k, 0.367 - 0.026 * k, k * 2.34, 5);
    } else {
      for (let k = 0; k < 4; k++)
        tuft(
          0.17 * Math.cos(k * 2.4),
          0.31 + 0.13 * k,
          0.17 * Math.sin(k * 2.4),
          0.248 - 0.019 * k,
          0.345,
          k * 2.4,
        );
    }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    return g;
  }
  const low = copse(false),
    lowPine = copse(true);
  const materials = Array.from({ length: 5 }, () => crownMaterial());
  const pick = (a) => a[Math.floor(rand() * a.length)];
  function plant(x, z, outer = false, bank = false) {
    const w = basin(x, z);
    if (w && w.gap < 1.82 && !bank) return;
    if (
      (Math.abs(x - 14) < 45 && Math.abs(z + 3) < 40) ||
      (Math.abs(x - 4) < 38 && Math.abs(z + 301) < 33)
    )
      return;
    const h = levelAt(x, z, height),
      q = near(x, z);
    if (
      h > 460 ||
      q?.d < 10.4 ||
      flats.some(([u, , v, a, b]) => Math.abs(x - u) < a + 7 && Math.abs(z - v) < b + 7)
    )
      return;
    const nearShore = w && w.gap < 13;
    if (w && w.gap < 15 && h < w.y - 0.5) return;
    if (Math.abs(height(x + 2, z) - h) > 4.1 || Math.abs(height(x, z + 1) - h) > 3.82) return;
    const group = noise(x * 0.0063, z * 0.0094) + 0.43 * noise(x * 0.044, z * 0.041);
    const pine = group < -0.23 || h > 434 || rand() < (nearShore ? 0.674 : 0.812);
    const small = nearShore && rand() < 0.51;
    const n = small ? 2 : pine ? 1 : 0;
    const size =
      (small ? 1.94 + rand() * 3.49 : pine ? 9.1 + rand() * 12.8 : 6.2 + rand() * 9.36) *
      (outer ? 1.32 : 1);
    if (q?.d < size * 0.73 + 2.88 || vista(x, z, h, size)) return;
    const color = new T.Color(pick(pine ? bark : fall));
    if (n === 0 && group < 0.09) color.lerp(new T.Color(0x567627), 0.48);
    color.multiplyScalar(1.27 + rand() * 0.69);
    const key = [n, x >> 9, z >> 9].join('.');
    if (!map.has(key)) map.set(key, { n, rows: [] });

    dummy.rotation.set((rand() - 0.5) * 0.14, rand() * 6.283, (rand() - 0.5) * 0.09);
    dummy.position.set(x, h - 0.131 * size, z);
    const r = size * (0.81 + rand() * 0.53) * (small ? 1.6 : 1);
    block(x, h, z, r * 0.49, size);
    dummy.scale.set(r, size, r * 0.98);
    dummy.updateMatrix();
    map.get(key).rows.push([dummy.matrix.clone(), color]);
  }
  for (let k = 0; k < 24100; k++) {
    const z = -2860 + rand() * 3320;
    const { x, w } = axis(z);
    plant(x + (k % 2 ? 1 : -1) * (w + rand() ** 1.46 * 230 + 1.44), z);
  }
  for (let i = 0; i < 8300; i++) plant((rand() - 0.5) * 1211, (rand() - 0.5) * 917, true);
  // Surrounding slope woodland.
  for (const [x0, z0, w, d, count] of [
    [6, 106, 1780, 1158, 21530],
    [-148, -966, 1450, 1203, 15820],
    [-369, -2144, 1870, 1430, 16401],
    [-899, -2697, 1204, 921, 7955],
  ]) {
    for (let i = 0; i < count; i++) {
      const x = x0 + (rand() - 0.5) * w,
        z = z0 + (rand() - 0.5) * d;
      if (near(x, z)?.d < 13) continue;
      const b = basin(x, z);
      if (b && b.gap < 8) continue;
      if (
        (Math.abs(x - 14) < 45 && Math.abs(z + 3) < 40) ||
        (Math.abs(x - 4) < 38 && Math.abs(z + 301) < 33)
      )
        continue;
      const h = levelAt(x, z, height);
      if (h > 510 || Math.abs(h - height(x + 1, z)) > 3.2 || Math.abs(h - height(x, z + 1.5)) > 3.4)
        continue;
      if (flats.some(([u, , v, a, b]) => Math.abs(x - u) < a + 9 && Math.abs(z - v) < b + 9))
        continue;
      const shade = noise(x * 0.0094, z * 0.0085) + noise(x * 0.022, z * 0.041) * 0.26;
      const cold = shade < 0.425 || h > 460;
      const color = new T.Color(pick(cold ? bark : fall)).multiplyScalar(
        (cold ? 0.93 : 0.74) + rand() * 0.55,
      );
      const s = 7.2 + rand() * 8.9;
      if (vista(x, z, h, s)) continue;
      block(x, h, z, s * 0.53, s * 1.12);
      const n = cold ? 4 : 3;
      const key = [n, x >> 9, z >> 9].join('.');
      if (!map.has(key)) map.set(key, { n, rows: [] });
      dummy.position.set(x, h - s * 0.1, z);
      dummy.scale.set(s, s * (cold ? 1.04 : 0.79), s * 0.88);
      dummy.rotation.set((rand() - 0.5) * 0.24, rand() * 6.28, 0);
      dummy.updateMatrix();
      map.get(key).rows.push([dummy.matrix.clone(), color]);
    }
  }
  for (const { n, rows } of map.values()) {
    const mesh = new T.InstancedMesh(
      [hardwood, spruce, under, low, lowPine][n],
      materials[n],
      rows.length,
    );
    mesh.name = ['山杨与桦林', '云杉林', '水畔灌木', '层林', '远山冷杉'][n];
    rows.forEach(([a, c], i) => {
      mesh.setMatrixAt(i, a);
      mesh.setColorAt(i, c);
    });
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }
  return (winter) => {
    for (const a of materials) a.color.setScalar(winter ? 1.58 : 1);
  };
}
