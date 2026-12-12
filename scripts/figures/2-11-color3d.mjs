import { C } from './svg.mjs';

const FONT = '"GS Text", "SHS", sans-serif';
import { colorTrack } from './2-11-color-data.mjs';

function make3d({ W, H, mode }) {
  const data = colorTrack;

  const xmin = 160, xmax = 172;
  const ymin = 80, ymax = 150;
  const zmin = 130, zmax = 155;

  const xstep = 2, ystep = 10, zstep = 5;

  const nx = v => (v - xmin) / (xmax - xmin);
  const ny = v => (v - ymin) / (ymax - ymin);
  const nz = v => (v - zmin) / (zmax - zmin);

  // 三种视角：front 正视、top 俯视（沿绿轴向下看 R-B 面）、iso 斜视
  const proj = mode === 'front'
    ? (x, y, z) => [x + 0.30 * z, y + 0.10 * z]
    : mode === 'top'
      ? (x, y, z) => [x, y]
      : (x, y, z) => [x + 0.42 * y, z + 0.22 * y - 0.05 * x];

  // 计算立方体投影边界
  const corners = [];

  for (const x of [0, 1])
    for (const y of [0, 1])
      for (const z of [0, 1])
        corners.push(proj(x, y, z));

  const px = corners.map(p => p[0]);
  const py = corners.map(p => p[1]);

  const minX = Math.min(...px);
  const maxX = Math.max(...px);
  const minY = Math.min(...py);
  const maxY = Math.max(...py);

  const pad = mode === 'top' ? 24 : 19;

  const sc = Math.min(
    (W - 2 * pad) / (maxX - minX),
    (H - 2 * pad) / (maxY - minY)
  );

  const mx = (minX + maxX) / 2;
  const my = (minY + maxY) / 2;

  const S = (x, y, z) => {
    const p = proj(x, y, z);
    return [
      W / 2 + (p[0] - mx) * sc,
      H / 2 - (p[1] - my) * sc
    ];
  };

  const parts = [];

  const seg = (a, b) =>
    `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`;

  const txt = (x, y, s, size, fill, anchor = 'middle', weight = 400) => {
    parts.push(
      `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" ` +
      `font-family='${FONT}' font-size="${size}" font-weight="${weight}" ` +
      `fill="${fill}" text-anchor="${anchor}">${s}</text>`
    );
  };

  // --------------------------------------------------
  // 1. 网格：去除重复绘制的线段
  // --------------------------------------------------

  const gridKeys = new Set();

  const grid = (a, b) => {
    const ka = a.map(v => v.toFixed(3)).join(',');
    const kb = b.map(v => v.toFixed(3)).join(',');

    const key = ka < kb ? ka + '|' + kb : kb + '|' + ka;

    if (gridKeys.has(key)) return;
    gridKeys.add(key);

    parts.push(
      `<path d="${seg(a, b)}" ` +
      `stroke="${C.k15}" stroke-width="0.38" ` +
      `stroke-opacity="0.72" fill="none"/>`
    );
  };

  // 红色方向的网格线
  for (let v = xmin; v <= xmax + 1e-6; v += xstep) {
    const x = nx(v);

    grid(S(x, 0, 0), S(x, 1, 0));
    grid(S(x, 1, 0), S(x, 1, 1));
  }

  // 绿色方向的网格线
  for (let v = ymin; v <= ymax + 1e-6; v += ystep) {
    const y = ny(v);

    grid(S(0, y, 0), S(1, y, 0));
    grid(S(0, y, 0), S(0, y, 1));
  }

  // 蓝色方向的网格线（俯视图不需要）
  if (mode !== 'top') {
    for (let v = zmin; v <= zmax + 1e-6; v += zstep) {
      const z = nz(v);

      grid(S(0, 1, z), S(1, 1, z));
      grid(S(0, 0, z), S(0, 1, z));
    }
  }

  // --------------------------------------------------
  // 2. 立方体外框
  // --------------------------------------------------

  const edges = [
    [[0,0,0],[1,0,0]],
    [[1,0,0],[1,1,0]],
    [[1,1,0],[0,1,0]],
    [[0,1,0],[0,0,0]],

    [[0,0,1],[1,0,1]],
    [[1,0,1],[1,1,1]],
    [[1,1,1],[0,1,1]],
    [[0,1,1],[0,0,1]],

    [[0,0,0],[0,0,1]],
    [[1,0,0],[1,0,1]],
    [[1,1,0],[1,1,1]],
    [[0,1,0],[0,1,1]]
  ];

  for (const [a, b] of edges) {
    parts.push(
      `<path d="${seg(S(...a), S(...b))}" ` +
      `stroke="${C.k45}" stroke-width="0.65" ` +
      `fill="none"/>`
    );
  }

  // --------------------------------------------------
  // 3. 散点：计算投影深度并排序
  // --------------------------------------------------

  const samples = data.map((d, index) => {
    const [r, g, b] = d;

    const x = nx(r);
    const y = ny(g);
    const z = nz(b);

    // 投影空间中的深度方向
    const depth = mode === 'front'
      ? -0.10 * x - 0.30 * y + z
      : 0.42 * x - y + 0.241 * z;

    return {
      index,
      r,
      g,
      b,
      p: S(x, y, z),
      depth
    };
  });

  // 远处先绘制，近处后绘制
  // 避免半透明散点因绘制顺序不合理而产生错误的遮挡关系
  const sortedSamples = [...samples].sort(
    (a, b) => a.depth - b.depth
  );

  // --------------------------------------------------
  // 4. 采样轨迹：按照原始时间顺序绘制
  // --------------------------------------------------

  if (samples.length > 1) {
    let path = '';

    for (let i = 0; i < samples.length; i++) {
      const p = samples[i].p;

      path += (i === 0 ? 'M' : 'L') +
        p[0].toFixed(2) + ' ' +
        p[1].toFixed(2);
    }

    // 淡化辅助轨迹，不抢夺 RGB 散点的视觉重点
    parts.push(
      `<path d="${path}" fill="none" ` +
      `stroke="${C.k70}" stroke-width="0.38" ` +
      `stroke-opacity="0.20" stroke-linejoin="round"/>`
    );
  }

  // --------------------------------------------------
  // 5. 绘制 RGB 散点
  // --------------------------------------------------

  for (const d of sortedSamples) {
    const p = d.p;

    parts.push(
      `<circle cx="${p[0].toFixed(2)}" ` +
      `cy="${p[1].toFixed(2)}" r="0.43" ` +
      `fill="rgb(${Math.round(d.r)},${Math.round(d.g)},${Math.round(d.b)})" ` +
      `fill-opacity="0.76" ` +
      `stroke="#FFFFFF" stroke-width="0.13" ` +
      `stroke-opacity="0.45"/>`
    );
  }

  // --------------------------------------------------
  // 6. 颜色变化方向：固定在上方空白区的长虚线箭头
  // --------------------------------------------------

  {
    // 方向按这一视角下「首帧 → 末帧」的屏幕位移取，图 6 向下、图 7 向上
    const p0 = samples[0].p, p1 = samples[samples.length - 1].p;
    let ux = p1[0] - p0[0], uy = p1[1] - p0[1];
    const l = Math.hypot(ux, uy) || 1;
    ux /= l; uy /= l;
    const tail = uy >= 0 ? [W * 0.64, H * 0.15] : [W * 0.24, H * 0.40];
    const len = 52;
    const tip = [tail[0] + ux * len, tail[1] + uy * len];
    const base = [tip[0] - ux * 4.6, tip[1] - uy * 4.6];
    const h1 = [base[0] - uy * 2.4, base[1] + ux * 2.4];
    const h2 = [base[0] + uy * 2.4, base[1] - ux * 2.4];
    // 轴线只画到三角底边稍前处：画到尖端时，1.05 pt 的线在三角收尖处比三角还宽，
    // 会在箭头尖外露出一小截，看起来像箭头上长了根刺
    const shaftEnd = [tip[0] - ux * 3.1, tip[1] - uy * 3.1];
    parts.push('<path d="' + seg(tail, shaftEnd) + '" stroke="' + C.ink + '" stroke-width="1.05" stroke-dasharray="5 3" fill="none"/>');
    parts.push('<path d="M' + tip[0].toFixed(2) + ' ' + tip[1].toFixed(2)
      + 'L' + h1[0].toFixed(2) + ' ' + h1[1].toFixed(2)
      + 'L' + h2[0].toFixed(2) + ' ' + h2[1].toFixed(2) + 'Z" fill="' + C.ink + '"/>');
    txt(tail[0], tail[1] - 5, '颜色变化方向', 5.2, C.k70, 'middle');
  }

  // --------------------------------------------------
  // 7. 坐标刻度
  // --------------------------------------------------

  // 红轴：减少刻度文字密度，避免数字挤在一起
  let xi = 0;

  for (let v = xmin; v <= xmax + 1e-6; v += xstep, xi++) {
    const p = S(nx(v), 0, 0);

    if (xi % 2 === 0 || Math.abs(v - xmax) < 1e-6) {
      txt(p[0], p[1] + 7, String(v), 3.8, C.k70);
    }
  }

  // 绿轴：每隔两个刻度显示一次
  let yi = 0;

  for (let v = ymin; v <= ymax + 1e-6; v += ystep, yi++) {
    // 正视/俯视：绿轴在左边；斜视：放到后侧边避开红轴刻度
    const p = (mode === 'front' || mode === 'top') ? S(0, ny(v), 0) : S(1, ny(v), 0);

    if (yi % 2 === 0) {
      if (mode === 'front' || mode === 'top') {
        txt(p[0] - 3, p[1] + 1.5, String(v), 3.8, C.k70, 'end');
      } else {
        txt(p[0] + 3, p[1] + 1.5, String(v), 3.8, C.k70, 'start');
      }
    }
  }

  // 蓝轴：正视时只隔一个标一次，避免刻度在短深度轴上挤成一团
  let zi = 0;
  for (let v = zmin; mode !== 'top' && v <= zmax + 1e-6; v += zstep, zi++) {
    const show = mode !== 'front' || zi % 2 === 0;
    const p = mode === 'front' ? S(1, 1, nz(v)) : S(0, 1, nz(v));
    if (!show) continue;

    if (mode === 'front') {
      txt(p[0] + 3, p[1] + 1.4, String(v), 3.8, C.k70, 'start');
    } else {
      txt(p[0] - 3, p[1] + 1.4, String(v), 3.8, C.k70, 'end');
    }
  }

  // --------------------------------------------------
  // 8. RGB 轴名称
  // --------------------------------------------------

  if (mode === 'front') {
    const lr = S(1, 0, 0);
    const lg = S(0, 1, 0);
    const lb = S(0, 1, 1);

    txt(lr[0] + 3, lr[1] + 11, 'red', 6.5, '#C0392B', 'start', 700);
    txt(3, lg[1] - 6, 'green', 6.5, '#1FA67A', 'start', 700);
    txt(lb[0] + 4, lb[1] - 2, 'blue', 6.5, '#2F6FD6', 'start', 700);
  } else if (mode === 'top') {
    const lr = S(1, 0, 0);
    const lg = S(0, 1, 0);

    txt(lr[0] + 3, lr[1] + 11, 'red', 6.5, '#C0392B', 'start', 700);
    txt(3, lg[1] - 6, 'green', 6.5, '#1FA67A', 'start', 700);
  } else {
    const lr = S(1, 0, 0);
    const lg = S(1, 1, 0);
    const lb = S(0, 0, 1);

    txt(lr[0] + 2, lr[1] + 11, 'red', 6.5, '#C0392B', 'start', 700);
    txt(lg[0] + 5, lg[1] + 2, 'green', 6.5, '#1FA67A', 'start', 700);
    txt(lb[0] - 5, lb[1] - 3, 'blue', 6.5, '#2F6FD6', 'end', 700);
  }

  return {
    vw: W,
    vh: H,
    body: parts.join('')
  };
}

/** 图 6：近正视角 */
export const colorFig6 = () =>
  make3d({ W: 168, H: 160, mode: 'top' });

/** 图 7：斜视 3D */
export const colorFig7 = () =>
  make3d({ W: 180, H: 144, mode: 'iso' });