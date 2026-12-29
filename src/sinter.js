import * as T from 'three';
import { noise } from './math.js';
import { axis, drops } from './watershed.js';
export function streams(g, m, r, clock) {
  const stone = m.weathered.clone();
  stone.color.set(0xd4a650);
  stone.name = '钙华 · 金沙';
  const flow = new T.MeshStandardMaterial({
    name: '水帘 · 浅瀑',
    color: 0xc5e5e5,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.78,
    roughness: 0.18,
  });
  const froth = new T.MeshStandardMaterial({ name: '碎沫', color: 0xe5f5f3, roughness: 0.62 });
  const film = new T.MeshStandardMaterial({
    name: '钙华浅流',
    color: 0xffefcc,
    vertexColors: true,
    map: stone.map,
    roughness: 0.225,
    side: T.DoubleSide,
  });
  for (const mat of [flow, film]) {
    mat.onBeforeCompile = (s) => {
      s.uniforms.time = clock;
      s.fragmentShader =
        'uniform float time;\n' +
        s.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `
       #include <normal_fragment_maps>
       vec3 p=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
       float grain=sin(9.*p.z+11.*p.y+5.*time+4.*sin(2.7*p.x+3.25*p.z))+sin(6.*p.x+7.*p.y+10.*time);
       normal=normalize(normal+mat3(viewMatrix)*vec3(grain*.095,0.,-.05*grain));
       diffuseColor.rgb+=vec3(.045*grain);
     `,
        );
    };
  }
  for (const [name, z0, rad, span] of drops) {
    const foot = axis(z0 - span * 0.6),
      head = axis(z0 + span * 0.59);
    const point = (u, v) => {
      // The rim meanders across the fall. Let secondary ledges break up the sheet.
      const q = u + 0.021 * Math.sin(4 * v + u * 8) + 0.013 * Math.sin(18 * v + u * 33);
      const z =
        z0 +
        span * (0.57 - 1.13 * v) -
        3.73 * Math.sin(v * 2.26) -
        q * q * 3.6 +
        noise(q * 6.52, z0) * 1.81 +
        noise(q * 15, v * 2.6) * 0.73;
      const x = axis(z0).x - (v - 0.31) * span * 0.31 + q * rad;
      const y =
        head.y +
        0.84 -
        (head.y - foot.y - 0.38) * v ** 1.43 +
        0.39 * noise(u * 17, v * 4) +
        0.126 * noise(u * 94, v * 11);
      return [x, y, z];
    };
    const rock = m.base.clone();
    rock.name = '钙华 · 湿岩';
    rock.color.set(0xa88248);
    g.sheet(
      rock,
      209,
      36,
      (u, v) => {
        const [x, y, z] = point(u * 2 - 1, v);
        return [x, y - 0.45, z + 1.59 + 0.66 * noise(x * 0.47, y * 0.57)];
      },
      38,
      7,
    );
    for (let i = 0; i < 254; i++) {
      const u = (r() - 0.5) * 2.09,
        v = r(),
        d = 0.31 + r() ** 2 * 1.85;
      const [x, y, z] = point(u, v);
      g.oval(
        i % 9 === 0 ? m.moss : v > 0.65 || r() < 0.46 ? rock : stone,
        x,
        y - d * 0.48,
        z + 1.54,
        d * (0.41 + r()),
        d * 0.91 + 0.4,
        d * 0.81,
        r() - 0.5,
        9,
        6,
      );
    }
    for (let i = 0; i < 168; i++) {
      const t = r() * 1.89 - 0.945;
      const volume = 0.56 + noise(t * 5.3, z0) * 0.47 + noise(t * 17.8, 0.51) * 0.27;
      if (volume < 0.45 && r() < 0.86) continue;
      const w = (0.006 + r() ** 2 * 0.053) * volume;
      const jet = 0.21 + r() * 0.5;
      const offset = r() * 0.193;
      g.sheet(flow, 5, 28, (u, v) => {
        const p = point(t + (u - 0.5) * w * (1.16 - 0.54 * v + 0.36 * Math.sin(v * 9 + t * 36)), v);
        return [
          p[0] + 0.23 * Math.sin(t * 53 + v * 7.1) * v,
          p[1] + 0.057 * Math.sin(v * 41 + u * 7) + offset,
          p[2] - jet * v - 0.047 * Math.cos(u * 6) - offset,
        ];
      });
      const [x, y, z] = point(t, 1);
      for (let k = 0; k < 4; k++)
        g.oval(
          froth,
          x + r() * 1.7 - 1.2,
          y + r() * 0.21 - 0.12,
          z - r() * 1.48,
          0.64 + r() * 0.75,
          0.12 + r() * 0.46,
          0.45 + r() * 0.55,
          0.16,
          6,
          4,
        );
      for (let k = 0; k < 8; k++)
        g.oval(
          froth,
          x + r() * 1.9 - 1,
          y + r() * 1.54,
          z - r() * 0.81,
          0.017 + r() * 0.067,
          0.042 + r() * 0.081,
          0.044,
          0.15,
          4,
          3,
        );
    }
    g.flush(name + ' · 瀑口');
  }
  const floor = (u, v) => {
    const z = -1734 - 430 * v;
    const { x, y, w } = axis(z);
    const X = x + (u - 0.5) * w * 2;
    return [
      X,
      y +
        0.48 +
        0.34 * noise(X * 0.104, z * 0.12) +
        0.16 * noise(X * 0.48, z * 0.53) -
        1.32 * (u * 2 - 1) ** 10,
      z,
    ];
  };
  g.sheet(film, 192, 678, floor, 13, 54);
  g.flush('金沙铺地 · 钙华浅流', (geo) => {
    const v = geo.attributes.position,
      colors = [];
    const ochre = new T.Color(0xc79036),
      shallow = new T.Color(0x7dbaab),
      cold = new T.Color(0x657f46);
    for (let i = 0; i < v.count; i++) {
      const a = v.getX(i),
        b = v.getZ(i);
      const { x, w } = axis(b);
      const bank = Math.abs((a - x) / w);
      const q =
        noise(a * 0.41, b * 0.27) +
        0.77 * noise(a * 0.158, b * 0.074) +
        0.26 * noise(a * 1.47, b * 0.58);
      const c = ochre
        .clone()
        .lerp(shallow, Math.min(0.94, Math.max(0.08, q - 0.42)))
        .lerp(cold, bank ** 6)
        .multiplyScalar(1.18 + r() * 0.33 + q * 0.27);
      colors.push(...c.toArray().map((v) => Math.min(1, v)));
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  });
  for (let i = 0; i < 670; i++) {
    const u = i % 2 ? 0.928 + r() * 0.074 : 0.072 - r() * 0.064;
    const [x, y, z] = floor(u, r()),
      w = 1.12 + 2.15 * r();
    g.oval(i % 3 ? m.moss : stone, x, y - 0.21, z, w, 0.48 + r() * 0.55, w * 1.18, 0.21, 7, 5);
    if (r() > 0.41)
      g.oval(m.shrub, x, y + 0.53, z, w * 0.71, 0.67 + r() * 1.62, w * 0.63, r() - 0.5, 7, 5);
  }

  for (let i = 0; i < 1510; i++) {
    const v = r() * 0.997,
      u = r() * 0.92,
      k = 0.014 + r() * 0.052;
    const path = [];
    for (let j = 0; j < 9; j++) {
      const p = floor(u + (j * k) / 8, v + Math.sin(j * 0.63) * 0.00183);
      p[1] += 0.012;
      path.push(p);
    }
    g.tube(stone, path, 0.032 + r() * 0.051, 5);
  }
  g.flush('金沙铺地');
}
