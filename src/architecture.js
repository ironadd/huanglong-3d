import { sides } from './geometry.js';
export function architecture(g, m, random, obstacles) {
  const { at, box, pillar, tube, sheet, oval, panel, flush } = g;
  function hall(name, x, y, z, angle, scale = 1, grey = false) {
    const w = 3.65,
      d = 2.75,
      h = 3.42;
    const brick = grey ? m.paving[1] : m.plaster;
    at(
      x,
      y,
      z,
      angle,
      () => {
        box(m.base, 0, 0.02, 0, 8.5, 0.38, 6.78);
        box(m.stoneRail, 0, 0.24, 0, 8.63, 0.14, 6.97);
        box(brick, 0, 1.85, -0.24, 7.24, 3.13, 4.86);
        // Timberwork facing the pools. The valley path sees the rear elevation.
        box(m.timber, 0, 3.08, -2.78, 7.56, 0.37, 0.29);
        box(m.frame, 0, 0.52, -2.75, 7.54, 0.31, 0.19);
        for (let bay = -3; bay <= 3; bay++) {
          const x = bay * 0.969;
          box(m.frame, x, 2.15, -2.746, 0.81, 1.21, 0.149);
          box(m.glass, x, 2.14, -2.827, 0.685, 1.021, 0.028);
          for (let j = -2; j <= 2; j++)
            box(m.timber, x + j * 0.125, 2.13, -2.871, 0.024, 1.045, 0.059);
          for (let j = -3; j <= 3; j++)
            box(m.timber, x, 2.13 + j * 0.143, -2.86, 0.699, 0.026, 0.033);
          box(m.timber, x, 1.51, -2.84, 0.801, 0.162, 0.17);
          for (const sign of [-1, 1])
            if (sign > 0 || bay === -3) {
              const a = x + sign * 0.486;
              box(m.frame, a, 1.89, -2.813, 0.119, 3.132, 0.173);
              for (let j = 0; j < 3; j++)
                box(
                  m.timber,
                  a,
                  3.06 + j * 0.144,
                  -2.85 - j * 0.118,
                  0.232 + j * 0.1,
                  0.114,
                  0.42 + j * 0.27,
                );
            }
        }
        for (let i = 0; i < 27; i++) {
          const x = (i - 13) * 0.277;
          tube(
            m.frame,
            [
              [x, 3.12, -2.66],
              [x, 3.395, -3.79],
            ],
            0.069,
            5,
          );
        }
        for (const s of sides) {
          at(s * 3.65, 0, -0.15, (s * Math.PI) / 2, () => {
            box(brick, 0, 1.91, 0, 5.82, 3.22, 0.25);
            box(m.timber, 0, 0.54, 0.131, 5.86, 0.161, 0.06);
            for (const d of [-2.61, -1.31, 0, 1.31, 2.61])
              box(m.frame, d, 1.924, 0.126, 0.098, 3.09, 0.133);
            for (const d of [-0.666, 0.666]) box(m.frame, d, 2.06, 0.146, 0.67, 0.919, 0.071);
            if (grey)
              for (let j = 0; j < 12; j++)
                for (let k = 0; k < 10; k++)
                  box(
                    m.paving[Math.floor(4 * random())],
                    -2.58 + k * 0.551 + (j % 2) * 0.244,
                    0.44 + j * 0.254,
                    0.133,
                    0.54,
                    0.239,
                    0.041,
                  );
            for (const t of sides) {
              box(brick, 0, 4.18, 0, 0.41, 1.69, 0.27);
              for (let i = 0; i < 4; i++)
                box(
                  m.paving[2],
                  t * (1.46 - i * 0.17),
                  3.66 + 0.43 * i,
                  0,
                  2.96 - i * 0.66,
                  0.52,
                  0.29,
                );
              tube(
                m.cap,
                [
                  [t * 3, 3.6, 0],
                  [t * 1.21, 4.28, 0],
                  [0, 5.21, 0],
                ],
                0.154,
                8,
              );
            }
          });
          for (let i = 0; i < 4; i++) {
            const X = s * (0.51 + i * 0.84);
            box(m.timber, X, 1.78, 2.225, 0.818, 2.85, 0.18);
            box(m.shade, X, 2.07, 2.33, 0.641, 1.62, 0.04);
            for (let k = -2; k <= 2; k++) box(m.frame, X + k * 0.118, 2.07, 2.36, 0.03, 1.6, 0.047);
            for (let k = -5; k <= 5; k++)
              box(m.timber, X, 2.07 + k * 0.138, 2.389, 0.64, 0.03, 0.033);
            box(m.frame, X, 0.86, 2.34, 0.64, 0.57, 0.06);
            if (!i) oval(m.brass, 0.211 * s, 1.34, 2.4, 0.067, 0.067, 0.054);
          }
          for (let i = 0; i < 2; i++) {
            const X = s * (i ? 3.41 : 1.65);
            pillar(grey ? m.paving[3] : m.timber, X, 1.91, 2.79, 0.128, 0.114, 3.19, 12);
            pillar(m.base, X, 0.46, 2.79, 0.19, 0.145, 0.31);
            for (let j = 0; j < 3; j++)
              box(m.timber, X, 3.08 + j * 0.16, 2.79, 0.46 + 0.29 * j, 0.114, 0.56 + 0.13 * j);
          }
          const W = grey ? 3.81 : 4.42,
            D = grey ? 3.42 : 3.85;
          function roof(u, v) {
            const end = Math.abs(u * 2 - 1),
              X = (u * 2 - 1) * (W - 0.13 * (1 - v));
            return [
              X,
              h + 0.18 + 1.66 * (1 - v) ** 1.55 + (0.16 + 0.35 * v) * end ** 6 * v,
              s * D * v,
            ];
          }
          sheet(m.tile, 34, 13, roof, 5, 2);
          for (let i = 0; i <= 44; i++) {
            const line = Array.from({ length: 10 }, (_, j) => roof(i / 44, j / 9));
            tube(i % 3 ? m.cap : m.tile, line, 0.053, 6);
            const [a, b, c] = line.at(-1);
            at(a, b, c, s === 1 ? 0 : Math.PI, () =>
              oval(m.cap, 0, -0.046, 0, 0.068, 0.075, 0.038, 0, 6, 4),
            );
          }
          tube(
            m.cap,
            Array.from({ length: 25 }, (_, i) => roof(i / 24, 1)),
            0.093,
            7,
          );
          const end = W * s;
          tube(
            m.cap,
            [
              [0, 5.24, 0],
              [end * 0.78, 5.24, 0],
              [end * 0.97, 5.34, 0],
              [end, 5.57, 0],
              [end * 0.97, 5.68, 0],
            ],
            [0.135, 0.134, 0.125, 0.111, 0.069],
            8,
            2,
          );
          for (const side of sides) {
            const line = Array.from({ length: 10 }, (_, j) => roof(side > 0 ? 1 : 0, j / 9));
            tube(m.paving[3], line, 0.12, 8);
            const [a, b, c] = line.at(-1);
            tube(
              m.cap,
              [
                [a, b, c],
                [a + 0.155 * side, b + 0.134, c + 0.096 * s],
                [a + 0.19 * side, b + 0.33, c + 0.19 * s],
              ],
              [0.104, 0.083, 0.05],
              7,
            );
          }
        }
        // Bronze ridge terminals and paired upturned hips on the main shrine.
        if (scale > 1.1) {
          for (const s of sides) {
            tube(
              m.brass,
              [
                [4 * s, 5.27, 0],
                [4.27 * s, 5.53, 0],
                [4.12 * s, 5.87, 0],
                [4.35 * s, 6.05, 0],
              ],
              [0.13, 0.105, 0.066, 0.01],
              8,
              2,
            );
            for (const u of sides) {
              tube(
                m.brass,
                [
                  [4.25 * s, 4.11, u * 3.84],
                  [4.54 * s, 4.41, u * 4.03],
                  [4.68 * s, 4.82, u * 4.16],
                ],
                [0.113, 0.077, 0.012],
                6,
                2,
              );
              for (let i = 0; i < 4; i++)
                oval(
                  m.brass,
                  4.36 * s,
                  3.924 + (0.3 - i * 0.1) ** 2 * 2.3,
                  u * (3.41 - 0.48 * i),
                  0.087,
                  0.16,
                  0.116,
                );
            }
          }
          pillar(m.brass, 0, 5.39, 0, 0.28, 0.135, 0.32, 14);
          oval(m.brass, 0, 5.64, 0, 0.222, 0.223, 0.222);
          pillar(m.brass, 0, 5.94, 0, 0.118, 0.01, 0.48, 12);
        }
        box(m.timber, 0, 3.014, 2.86, 7.44, 0.27, 0.24);
        box(m.frame, 0, 2.993, 3.032, 2.01, 0.62, 0.15);
        panel(m.lettering(name, 'plaque'), 0, 2.995, 3.12, 1.91, 0.566);
        for (let i = 0; i < 2; i++)
          box(m.paving[1], 0, 0.086 + 0.124 * i, 3.96 - 0.31 * i, 2.91, 0.165, 0.37);
      },
      scale,
    );
    flush(name);
    const W = scale * (angle ? 3.57 : 4.21),
      D = scale * (angle ? 4.15 : 3.68);
    obstacles.push([x - W, z - D, x + W, z + D, y + 5.68 * scale]);
  }

  function compound(x, y, z, w, d, main, label) {
    box(m.base, x, y - 3.92, z, w * 2, 7.81, d * 2);
    box(m.paving[1], x, y, z, 2 * w + 0.19, 0.18, 2 * d + 0.18);
    for (let k = 0; k < 2 * d - 1; k += 1.68)
      box(m.paving[k % 2 < 1 ? 2 : 3], x, y + 0.094, z - d + k + 0.83, 4.33, 0.025, 1.65);
    for (const sign of sides) {
      box(m.plaster, x + w * sign, y + 1.05, z, 0.47, 2.03, d * 2);
      box(m.tile, x + w * sign, y + 2.12, z, 0.75, 0.19, d * 2);
      for (const u of sides) {
        box(m.plaster, x + sign * (w + 2) * 0.5, y + 1.02, z + d * u, w - 2, 2.01, 0.42);
        box(m.tile, x + sign * (w + 2) * 0.5, y + 2.12, z + d * u, w - 1.7, 0.19, 0.64);
      }
    }
    for (const sign of sides) {
      for (let b = -w + 2; b < w - 1; b += 3.76) {
        if (Math.abs(b) < 3.57) continue;
        box(m.paving[2], x + b, y + 1.087, z + sign * d, 0.62, 2.014, 0.681);
        box(m.cap, x + b, y + 2.19, z + sign * d, 0.75, 0.201, 0.82);
        box(m.base, x + b, y + 0.27, z + sign * d, 0.75, 0.44, 0.79);
      }
    }
    // Staggered willow clumps screen the outer terrace behind the shrine.
    for (let i = 0; i < 154; i++) {
      const a = random() * 2 - 1,
        b = random();
      let X = x + a * (w + 9.7),
        Z = z + d + 1.53 + b * 9.12;
      if (i < 55) {
        X = x + (i % 2 ? 1 : -1) * (w + 1.58 + b * 3.87);
        Z = z + a * (d + 2.5);
      }
      if (near(X, Z)?.d < 6 || (X < x - w && Z < z - 13)) continue;
      const h = 1.56 + random() ** 2 * (main ? 5.4 : 3.35);
      pillar(m.frame, X, y + h * 0.31 - 1.38, Z, 0.147, 0.076, h * 0.74 + 2.8, 6);
      for (let j = 0; j < 5; j++) {
        const u = Math.cos(j * 2.4) * (0.55 + random() * 0.96),
          v = Math.sin(j * 2.4) * 1.31,
          H = h * (0.71 + random() * 0.39);
        tube(
          m.frame,
          [
            [X, y - 1, Z],
            [X + u * 0.47, y + H * 0.52, Z + v * 0.43],
            [X + u, y + H, Z + v],
          ],
          [0.148, 0.078, 0.022],
          5,
        );
        oval(
          j % 4 ? m.shrub : m.moss,
          X + u,
          y + H,
          Z + v,
          0.66 + h * 0.17,
          0.78 + h * 0.088,
          0.93 + h * 0.135,
          random() - 0.5,
          7,
          5,
        );
      }
    }
    flush(label + ' · 院落');
    hall(label, x, y + 0.11, z - d + 5, Math.PI, main ? 1.26 : 1.06);
    for (const side of sides) {
      const row = main ? ['东厢', '西厢'] : ['左殿', '右殿'];
      hall(row[side > 0 ? 1 : 0], x + side * (w - 4.5), y + 0.1, z - 6, (-side * Math.PI) / 2, 0.95);
      if (main)
        hall(
          side > 0 ? '钟楼' : '鼓楼',
          x + side * (w - 4.5),
          y + 0.1,
          z + 8,
          (-side * Math.PI) / 2,
          1.11,
        );
    }
    const s = main ? 2.47 : 1.91;
    hall(main ? '黄龙殿' : '中殿', x, y + 0.1, z + d - s * 4.19, Math.PI, s);
    if (main) hall('重檐金顶', x, y + 7.62, z + d - s * 4.19, Math.PI, 1.911);
    for (let i = -5; i <= 5; i++) {
      if (Math.abs(i) < 2) continue;
      pillar(m.stoneRail, x + i * 1.75, y + 0.35, z - 5, 0.53, 0.4, 0.61, 9);
      oval(m.moss, x + i * 1.75, y + 1.04, z - 5, 0.699, 0.738, 0.674, 0, 8, 5);
    }
    flush(label + ' · 石盆');
  }
  compound(14, 55.15, -3, 29, 26, true, '黄龙古寺');
  compound(4, 25.4, -301, 25, 21, false, '黄龙中寺');
  for (const [x, y, z, w, d] of flats) {
    box(m.timber, x, y - 0.21, z, 2 * w, 0.33, 2 * d);
    for (let j = -d; j < d; j += 0.31)
      box(m.timber, x, y - 0.048, z + j + 0.154, 2 * w, 0.085, 0.303);
    for (let k = -w + 0.29; k <= w; k += 2.76)
      for (let j = -d + 0.24; j <= d; j += 2.42)
        pillar(m.frame, x + k, y - 6.43, z + j, 0.152, 0.127, 12.61, 7);
  }
  flush('观景台');
  // The forecourt leads to the gateway, set just under the timber bridge level.
  for (let i = 0; i < 44; i++)
    box(m.paving[i % 4], 14, 54.89, -29.24 - i * 0.476, 4.33, 0.382, 0.478);
  for (const a of [-2.21, 2.21]) {
    box(m.base, 14 + a, 54.76, -39.52, 0.33, 0.84, 21.21);
    for (let k = 0; k < 9; k++)
      pillar(m.stoneRail, 14 + a, 55.46, -29.54 - k * 2.19, 0.108, 0.095, 0.774, 6);
    box(m.stoneRail, 14 + a, 55.86, -38.32, 0.16, 0.142, 17.78);
  }
  for (let i = 0; i < 4; i++)
    box(m.paving[i], 14, 54.951 + i * 0.094, -30.12 + i * 0.392, 3.83, 0.294, 0.412);
  for (let i = 0; i < 83; i++)
    box(m.paving[i % 4], 4 - i * 0.51, 25.076, -326.74, 0.519, 0.493, 4.42);
  for (let i = 0; i < 9; i++) box(m.paving[i % 4], 4, 25.16, -326.74 + i * 0.541, 4.42, 0.511, 0.556);
  for (let i = 0; i < 18; i++)
    box(m.paving[i % 4], -39 - i * 0.667, 25.076, -326.74 + i * 0.6, 0.923, 0.493, 4.45);
  flush('寺前石径');
}
import { flats, near } from './route.js';
