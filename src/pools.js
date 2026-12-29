import * as T from 'three';
import { pools, axis, basin } from './watershed.js';
import { near } from './route.js';
import { noise, clamp, smooth, seedRandom } from './math.js';

// Clip convex cells against perpendicular bisectors. A shared continuous
// deformation bends both sides of a lip together, even on the steep runs.
function clip(poly, dx, dz, delta) {
  const result = [];
  for (let i = 0; i < poly.length; i++) {
    const [x, z] = poly[i],
      [u, v] = poly[(i + 1) % poly.length];
    const a = x * dx + z * dz - delta,
      b = u * dx + v * dz - delta;
    if (a <= 0) result.push([x, z]);
    if (a > 0 != b > 0) {
      const t = a / (a - b);
      result.push([x + (u - x) * t, z + (v - z) * t]);
    }
  }
  return result;
}

function tessellate(x, z, siteList, w) {
  let p = [
    [-2 * w, -2 * w],
    [2 * w, -2 * w],
    [2 * w, 2 * w],
    [-2 * w, 2 * w],
  ];
  for (const [u, v] of siteList) {
    const dx = u - x,
      dz = v - z,
      d2 = dx * dx + dz * dz;
    if (d2 < 0.001 || d2 > 12 * w * w) continue;
    p = clip(p, dx, dz, d2 / 2);
  }
  const line = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length];
    const n = Math.max(
      1,
      Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / (z > 0 ? 0.44 : Math.min(0.812, w / 7))),
    );
    for (let k = 0; k < n; k++)
      line.push([x + a[0] + ((b[0] - a[0]) * k) / n, z + a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return line;
}
function warp(u, v, aspect, s) {
  // Three shears bend a common edge continuously. Each depends on the
  // transverse coordinate only, keeping the planar deformation invertible.
  const x = u * aspect,
    S = Math.min(s, 8),
    a = x / S;
  const h = (q) =>
    0.251 * Math.sin(q * 1.61) +
    0.136 * Math.sin(q * 3.77 + 0.59) +
    0.047 * Math.cos(q * 8.53 - 0.32) +
    0.023 * Math.sin(q * 16.03);
  const z = v + S * h(a) + 0.17 * noise(v * 0.92, x * 0.87);
  const d = x + S * h(z / S + 0.74);
  const Z = z + S * 0.71 * h(d / S + 5.74) + 0.067 * noise(d * 1.61, z * 1.03);
  return [d + axis(Z).x + S * 0.43 * h(Z / S + 15.52), Z];
}
function patch(scene, mat, name) {
  const p = [],
    uv = [],
    color = [],
    index = [];
  function point(x, y, z, c) {
    const i = p.length / 3;
    p.push(x, y, z);
    uv.push(x * 0.33, z * 0.33 + y * 0.33);
    color.push(clamp(c.r), clamp(c.g), clamp(c.b));
    return i;
  }
  function ring(a, b) {
    for (let i = 0, l = a.length; i < l; i++) {
      const j = (i + 1) % l;
      index.push(a[i], a[j], b[i], a[j], b[j], b[i]);
    }
  }
  function finish() {
    if (!p.length) return;
    const g = new T.BufferGeometry();
    for (const [name, d, n] of [
      ['position', p, 3],
      ['color', color, 3],
      ['uv', uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(d, n));
    g.setIndex(index);
    if (mat.name.startsWith('彩池')) {
      // A sinuous outline can put a few facets on the other side of a
      // radial spoke. Keep every element of the free surface horizontal.
      const indices = g.index.array;
      for (let i = 0; i < indices.length; i += 3) {
        const a = 3 * indices[i],
          b = 3 * indices[i + 1],
          c = 3 * indices[i + 2];
        if ((p[b + 2] - p[a + 2]) * (p[c] - p[a]) < (p[c + 2] - p[a + 2]) * (p[b] - p[a])) {
          const t = indices[i + 1];
          indices[i + 1] = indices[i + 2];
          indices[i + 2] = t;
        }
      }
      const up = new Float32Array(p.length);
      for (let i = 1; i < up.length; i += 3) up[i] = 1;
      g.setAttribute('normal', new T.BufferAttribute(up, 3));
    } else g.computeVertexNormals();
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, mat);
    mesh.name = name + ' · ' + mat.name;
    mesh.castShadow = mat.name.startsWith('钙华');
    mesh.receiveShadow = true;
    mesh.userData.landmark = true;
    scene.add(mesh);
  }
  return { point, index, ring, finish };
}
export function rimstone(scene, g, m, random, clock) {
  const mat = new T.MeshStandardMaterial({
    name: '彩池 · 碧水',
    vertexColors: true,
    roughness: 0.159,
    metalness: 0.105,
    transparent: false,
    opacity: 1.0,
    side: T.DoubleSide,
  });
  mat.forceSinglePass = true;
  mat.onBeforeCompile = (s) => {
    s.uniforms.flowTime = clock;
    s.fragmentShader =
      'uniform float flowTime;\n' +
      s.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
 #include <normal_fragment_maps>
 vec3 p=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
 float wave=sin(1.43*p.z+3.2*p.x+.71*flowTime+2.71*sin(p.z-p.x*.86))+.31*sin(p.z*6.1+p.x*1.75-flowTime);
 float drift=cos(p.x*1.92-p.z*4.67-flowTime*.6+sin(p.x*.82))+.39*sin(p.z*4.71+p.x*6.38+flowTime*.82);
 normal=normalize(normal+mat3(viewMatrix)*vec3(.011*wave,0.,.012*drift));
 vec3 refl=reflect(normalize(p-cameraPosition),vec3(.012*wave,1.,.023*drift));
 float a=atan(refl.x,refl.z);
 float shore=.26+.089*sin(a*4.)+.044*cos(a*12.)+.011*wave+.017*drift+.04*sin(a*56.)+.019*sin(a*220.);
 vec3 glint=mix(mix(vec3(.009,.057,.037),vec3(.203,.123,.01),smoothstep(-.12,.74,sin(a*7.)+sin(a*15.)*.44)),vec3(.26,.52,.77),smoothstep(shore-.01,shore+.016,refl.y));
 diffuseColor.rgb=mix(diffuseColor.rgb,glint,clamp(.48-abs(refl.y)*.75,0.,.38));
 `,
      );
  };

  const lip = new T.MeshStandardMaterial({
    name: '钙华 · 池堤',
    roughness: 0.71,
    side: T.DoubleSide,
    vertexColors: true,
  });
  const deep = [
    [0x009392, 0x08bad3, 0x17b5bf, 0x039cac, 0x027f74, 0x27778b],
    [0x18ac9a, 0x39bebb, 0x549c8a, 0x46b497, 0x498a6c],
    [0x559a7b, 0x66a47e, 0x52b9a9, 0x69966e, 0xaeae65],
  ];
  const sand = new T.Color(0xd2b26a),
    cream = new T.Color(0xeac478),
    gold = new T.Color(0x915022),
    shoal = new T.Color(0x72c2a2);
  const tally = {};
  for (const [name, from, to, w, aspect, kind] of pools) {
    const skin = patch(scene, mat, name),
      wall = patch(scene, lip, name);
    const pts = [];
    const r = 105 / aspect;
    // Free sites. Vary the exclusion radius so large, still water is interrupted by
    // many small shallow shelves rather than a honeycomb of equal cells.
    for (let i = 0; i < (8 * (r * 2 + 6 * w) * (to - from + 6 * w)) / (w * w); i++) {
      const x = (random() * 2 - 1) * (r + 3 * w),
        z = from - 3 * w + (to - from + 6 * w) * random();
      const limit =
        w *
        clamp(
          0.818 + noise(x * 0.052, z * 0.051) * 0.57 + 0.32 * noise(x * 0.029, z * 0.031),
          0.336,
          1.7,
        );
      if (
        !pts.some(([a, b]) => Math.abs(a - x) < limit && (a - x) ** 2 + (b - z) ** 2 < limit * limit)
      )
        pts.push([x, z]);
    }
    let total = 0;
    for (const [x, z] of pts) {
      if (z < from || z > to) continue;
      const [X, Z] = warp(x, z, aspect, w);
      const b = basin(X, Z);
      if (!b || b.gap > 1.4 || near(X, Z)?.d < 6) continue;
      const line = tessellate(x, z, pts, w);
      if (line.length < 4) continue;
      const boundary = line.map(([a, c]) => warp(a, c, aspect, w));
      const y = b.y + (0.53 + random() * 0.14) + 0.145 * noise(X * 0.073, Z * 0.068);
      const color = new T.Color(deep[kind][Math.floor(random() * deep[kind].length)]);
      const light = clamp(0.142 + noise(X * 0.058, Z * 0.051) * 0.76 + random() * 0.39);
      color
        .lerp(shoal, light * 0.61)
        .lerp(sand, light ** 4 * 0.68)
        .multiplyScalar(0.56 + random() * 0.31);
      const scale = 0.68 + random() * 0.51;
      let prior;
      const n = boundary.length;
      const verts = boundary.map(([a, c], i) => {
        const A = boundary[(i + n - 1) % n],
          B = boundary[(i + 1) % n];
        const u = 0.87 * a + 0.065 * (A[0] + B[0]),
          v = 0.87 * c + 0.065 * (A[1] + B[1]);
        const len = Math.hypot(u - X, v - Z);
        const e =
          clamp(0.215 + 0.27 * noise(a * 0.46, c * 0.46) + 0.119 * random(), 0.067, 0.584) * scale;
        return {
          x: u,
          z: v,
          len,
          e,
          rise: 0.126 + 0.146 * noise(a * 0.34, c * 0.34) + 0.053 * random(),
          hue: noise(a * 0.19, c * 0.29),
        };
      });
      // Lay a constrained triangulation over the actual, concave shoreline.
      // Long edges share midpoint indices. Depth is measured to the shore
      // rather than along a ray that might cut back through the rim.
      const path = verts.map(({ x, z }) => new T.Vector2(x, z));
      const triangles = T.ShapeUtils.triangulateShape(path, []);
      const rng = seedRandom(17591 + total);
      // Four independent sediment samples per node also seed the clump field.
      const grain = new Float32Array(n);
      for (let k = 0; k < n; k++) grain[k] = (random() + random() + random() + random()) * 0.25;
      const ids = [],
        edgeMid = new Map();
      function vertex(i) {
        if (ids[i] !== undefined) return ids[i];
        const { x: u, y: v } = path[i];
        let edge = Infinity;
        for (let k = 0; k < n; k++) {
          const P = path[k],
            Q = path[(k + 1) % n],
            dx = Q.x - P.x,
            dz = Q.y - P.y;
          const f = clamp(((u - P.x) * dx + (v - P.y) * dz) / (dx * dx + dz * dz || 1));
          edge = Math.min(edge, (u - P.x - f * dx) ** 2 + (v - P.y - f * dz) ** 2);
        }
        const t =
          1 -
          smooth(
            0.08,
            Math.min(2.95, w * 0.321),
            Math.sqrt(edge) + 0.48 * noise(u * 0.49, v * 0.52) + 0.28 * noise(u * 0.279, v * 0.323),
          );
        const tint = color
          .clone()
          .lerp(shoal, t * 0.57)
          .lerp(sand, t ** 2 * (0.52 + light * 0.31));
        tint.multiplyScalar(0.79 + 0.19 * noise(u * 0.31, v * 0.39) + 0.169 * rng());
        return (ids[i] = skin.point(u, y, v, tint));
      }
      function split(a, b, c, depth = 0) {
        const ab = path[a].distanceToSquared(path[b]),
          ac = path[a].distanceToSquared(path[c]),
          bc = path[b].distanceToSquared(path[c]);
        if (depth >= 11 || Math.max(ab, ac, bc) < (z > 0 ? 1.25 : 2.9)) {
          skin.index.push(vertex(a), vertex(c), vertex(b));
          return;
        }
        if (bc >= ab && bc >= ac) [a, b, c] = [b, c, a];
        else if (ac >= ab && ac >= bc) [a, b, c] = [c, a, b];
        const id = Math.min(a, b) * 65536 + Math.max(a, b);
        let middle = edgeMid.get(id);
        if (middle === undefined) {
          middle = path.length;
          path.push(path[a].clone().lerp(path[b], 0.5));
          edgeMid.set(id, middle);
        }
        split(a, middle, c, depth + 1);
        split(middle, b, c, depth + 1);
      }
      for (const [a, b, c] of triangles) split(a, b, c);
      for (const [distance, height, bright] of [
        [-1.24, -0.095, 0.76],
        [-0.9, 0, 1.02],
        [-0.31, 1, 1.12],
        [0.21, 0.52, 1.05],
        [0.41, -0.37, 0.96],
        [0.39, -1.3, 0.79],
        [0.31, -4.3, 0.56],
      ]) {
        const row = verts.map(({ x: a, z: c, len, e, rise, hue }) => {
          const k = distance * Math.min(0.31, e / Math.max(0.02, len));
          const u = a + (a - X) * k,
            v = c + (c - Z) * k;
          const tint = gold
            .clone()
            .lerp(cream, clamp(0.42 + 0.34 * hue + height * 0.18 + random() * 0.11))
            .multiplyScalar(bright * (0.78 + 0.25 * random() + grain[0] * 0.1));
          return wall.point(u, y + (height < 0 ? height : rise * height), v, tint);
        });
        if (prior) wall.ring(prior, row);
        prior = row;
      }
      total++;
      const chance = kind === 2 ? 0.41 : b.gap > -5 ? 0.32 : name === '五彩池' ? 0.117 : 0.18;
      if (random() < chance) {
        const a = verts[Math.floor(random() * n)],
          q = near(a.x, a.z);
        if (!q || q.d > 7)
          shrub(g, m, random, a.x, y, a.z, 1.09 + random() * (kind === 2 ? 2.4 : 2.15));
      }
    }
    tally[name] = total;
    skin.finish();
    wall.finish();
    g.flush(name + ' · 水际');
  }
  return tally;
}
function shrub(g, m, r, x, y, z, s) {
  g.at(
    x,
    y,
    z,
    r() * 6.28,
    () => {
      g.oval(m.weathered, 0, -0.19, 0, 0.91, 0.43, 0.79, 0.05, 8, 5);
      g.oval(m.moss, 0.01, 0.03, 0.01, 0.87, 0.206, 0.66, 0.06, 7, 4);
      const dry = r() < 0.24;
      for (let i = 0; i < 5; i++) {
        const a = i * 2.39,
          v = 0.23 + r() * 0.42;
        const u = Math.cos(a) * v,
          w = Math.sin(a) * v,
          h = 0.61 + r() * 0.92;
        g.tube(
          m.frame,
          [
            [0, -0.46, 0],
            [u * 0.36, h * 0.47, w * 0.35],
            [u, h, w],
            [u * 1.2, h + 0.21, w - 0.09],
          ],
          [0.081, 0.057, 0.028, 0.007],
          4,
        );
        if (dry) continue;
        for (let j = 0; j < 3; j++) {
          const m1 = (j + i) % 3 ? m.shrub : m.moss;
          g.oval(
            m1,
            u + r() * 0.5 - 0.25,
            h + r() * 0.4 - 0.1,
            w + r() * 0.47 - 0.24,
            0.32 + r() * 0.25,
            0.27 + r() * 0.24,
            0.48,
            r() - 0.5,
            6,
            4,
          );
        }
      }
    },
    s,
  );
}
