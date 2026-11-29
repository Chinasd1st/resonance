// 2-10 两支 Python 程序的 SVG 版（viewBox 单位 = pt，与成品 1:1）：
//   随机相切圆…嵌套.py  → 圆内随机投点、逐层内切装填；坐标渲染 / 主色亮度 / 实心
//   山峰模拟.py          → 同一套装填当圆锥，按高度累加投影成横向色带
// 雪花仍用 2-10-fractals.mjs 里原有的矢量稿（雪花分形.py 的单臂递归与 φ 雪花/晶簇对不上）。
// 随机数用固定种子：版面可复现，重跑不会换一张图。
import { C } from './svg.mjs';

const DEG = Math.PI / 180;

/** mulberry32：小而稳定的定种子 PRNG */
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hyp = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const hex = (r, g, b) => '#' + [r, g, b]
  .map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0'))
  .join('').toUpperCase();
const f1 = v => (Math.round(v * 10) / 10).toFixed(1);

/** 线段数组 → 单个 path，等比居中装进 W×H */
function packSegs(segs, W, H, pad, stroke, width) {
  let mnx = Infinity, mxx = -Infinity, mny = Infinity, mxy = -Infinity;
  for (const [x1, y1, x2, y2] of segs) {
    mnx = Math.min(mnx, x1, x2); mxx = Math.max(mxx, x1, x2);
    mny = Math.min(mny, y1, y2); mxy = Math.max(mxy, y1, y2);
  }
  const s = Math.min((W - 2 * pad) / Math.max(mxx - mnx, 1e-6), (H - 2 * pad) / Math.max(mxy - mny, 1e-6));
  const ox = (W - (mxx - mnx) * s) / 2 - mnx * s;
  const oy = (H - (mxy - mny) * s) / 2 - mny * s;
  let d = '';
  for (const [x1, y1, x2, y2] of segs) {
    d += 'M' + f1(x1 * s + ox) + ' ' + f1(y1 * s + oy) + 'L' + f1(x2 * s + ox) + ' ' + f1(y2 * s + oy);
  }
  return { vw: W, vh: H, body: '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round"/>' };
}

/* ---------------- 2. 随机相切圆 ---------------- */

/**
 * 原程序 add()：在父圆内随机投 points 个点，每个点取「到父圆边」与「到已放圆」
 * 的较小余量为半径；eta 控制取最大半径的概率。depth 为嵌套层数。
 */
function packCircles({ points, depth, eta, seed, maxCircles = 700 }) {
  const rnd = prng(seed);
  const cl = [{ p: [0, 0], r: 1, parent: -1, depth: 0 }];
  function add(index) {
    const c = cl[index];
    if (c.depth > depth) return false;
    const pts = [];
    for (let i = 0; i < points; i++) {
      let p;
      do {
        p = [c.p[0] + (rnd() * 2 - 1) * c.r, c.p[1] + (rnd() * 2 - 1) * c.r];
      } while (hyp(p, c.p) > c.r);
      pts.push(p);
    }
    const placed = [];
    while (pts.length) {
      const p = pts.shift();
      let mr = c.r - hyp(p, c.p);
      for (const q of placed) mr = Math.min(mr, hyp(p, q.p) - q.r);
      if (mr <= 1e-4) continue;
      const nr = rnd() < eta ? mr : rnd() * mr;
      if (nr <= 1e-4) continue;
      const node = { p, r: nr, parent: index, depth: c.depth + 1 };
      placed.push(node);
      for (let i = pts.length - 1; i >= 0; i--) if (hyp(pts[i], p) <= nr) pts.splice(i, 1);
    }
    cl.push(...placed);
    return true;
  }
  let i = 0, I = -1;
  while (I === -1 || i < I) {
    if (i >= cl.length || cl.length > maxCircles) break;
    if (!add(i)) I = cl.length;
    i++;
  }
  return cl;
}

/** 坐标渲染：色相取相对父圆的方向（6 段），明度随距离 1-e^-d 上升 */
function coordColor(dx, dy) {
  const md = Math.hypot(dx, dy);
  let t = Math.abs(Math.atan2(dy, dx) / Math.PI * 3);
  if (dx < 0 && dy > 0) t = 3 - t;
  else if (dx < 0 && dy <= 0) t = 3 + t;
  else if (dx > 0 && dy < 0) t = 6 - t;
  const c = clamp(Math.floor(t), 0, 5), f = t - c;
  let r = 0, g = 0, b = 0;
  if (c === 0) { r = 1; g = f; }
  else if (c === 1) { r = 1 - f; g = 1; }
  else if (c === 2) { g = 1; b = f; }
  else if (c === 3) { g = 1 - f; b = 1; }
  else if (c === 4) { r = f; b = 1; }
  else { r = 1; b = 1 - f; }
  const k = 1 - Math.exp(-md * 3.4);
  return hex(r * k, g * k, b * k);
}

function circleFig({ W, H, points, depth, eta, seed, mode, bg, main = '#FFC000' }) {
  const cl = packCircles({ points, depth, eta, seed });
  const cx = W / 2, cy = H / 2, rad = Math.min(W, H) / 2 - 2;
  const rmax = Math.max(...cl.map(c => c.r));
  const ring = bg === '#000000' ? 'none' : (mode === 'main' ? main : '#9AA6B8');
  const parts = ['<circle cx="' + cx + '" cy="' + cy + '" r="' + rad.toFixed(2) + '" fill="' + bg
    + '" stroke="' + ring + '" stroke-width="0.5" stroke-opacity="0.85"/>'];
  for (let i = 1; i < cl.length; i++) {
    const c = cl[i], par = cl[c.parent];
    const x = cx + c.p[0] * rad, y = cy + c.p[1] * rad, r = c.r * rad;
    let fill = '#111111', stroke = 'none';
    if (mode === 'coord') {
      fill = coordColor(c.p[0] - par.p[0], c.p[1] - par.p[1]);
      stroke = '#141414';
    } else if (mode === 'main') {
      const f = 0.38 + 0.62 * Math.pow(1 - c.r / rmax, 0.55);
      parts.push('<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="' + r.toFixed(2)
        + '" fill="' + main + '" fill-opacity="' + f.toFixed(3) + '" stroke="' + main
        + '" stroke-width="0.28" stroke-opacity="0.9"/>');
      continue;
    }
    parts.push('<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="' + r.toFixed(2)
      + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (mode === 'coord' ? 0.3 : 0)
      + '"' + (mode === 'coord' ? ' stroke-opacity="0.55"' : '') + '/>');
  }
  return { vw: W, vh: H, body: parts.join('') };
}

/** image17：主色亮度 + 嵌套（黑底、金圈） */
export const circleMainNested = () => circleFig({ W: 168, H: 168, points: 30, depth: 2, eta: 0.3, seed: 138, mode: 'main', bg: '#000000', main: '#FFC000' });
/** image18：坐标渲染 + 嵌套（黑底、彩圈） */
export const circleCoordNested = () => circleFig({ W: 168, H: 168, points: 20, depth: 2, eta: 0.3, seed: 56, mode: 'coord', bg: '#000000' });
/** image19：主色亮度（白底） */
export const circleMain = () => circleFig({ W: 166, H: 166, points: 50, depth: 1, eta: 0.3, seed: 43, mode: 'main', bg: '#FFFFFF', main: '#C79A00' });
/** image20：坐标渲染（白底、细密） */
export const circleCoord = () => circleFig({ W: 170, H: 170, points: 300, depth: 1, eta: 0.01, seed: 74, mode: 'coord', bg: '#FFFFFF' });
/** image21：纯实心（白底、黑圆） */
export const circlePlain = () => circleFig({ W: 170, H: 170, points: 150, depth: 1, eta: 1, seed: 100, mode: 'plain', bg: '#FFFFFF' });

/* ---------------- 3. 山峰模拟.py ---------------- */

/**
 * 每个圆锥在点 (x,y) 的截面高度 = floor((r-d)/slope)*slope；
 * 沿父链累加得到总海拔，再按行画成横向色带（顶部深、底部亮）。
 */
function mountainFig({ W, H, points, depth, eta, seed, theta, slope, color, R = 250 }) {
  const cl = packCircles({ points, depth, eta, seed });
  const Ri = Math.trunc(R), Si = Math.trunc(slope);
  const ct = Math.cos(theta), st = Math.sin(theta);
  const rot = p => [p[0] * ct + p[1] * st, p[1] * ct - p[0] * st];
  const circles = cl.map(c => {
    const p = rot([c.p[0] * R, c.p[1] * R]);
    return { p, r: c.r * R, parent: c.parent };
  });
  // 忠实复刻 scz()：先找到最后一个包含该点的圆，再从它的父节点开始累加；
  // calz() 的 Python 原式是 (slope*(r-d))//slope，等价于 floor(r-d)。
  const heightAt = (x, y) => {
    let hit = -1;
    for (let i = circles.length - 1; i >= 0; i--) if (hyp(circles[i].p, [x, y]) <= circles[i].r) { hit = i; break; }
    let idx = hit === -1 ? -1 : circles[hit].parent;
    let z = 0;
    while (idx !== -1) {
      const c = circles[idx];
      z += Math.floor(c.r - hyp(c.p, [x, y]));
      idx = c.parent;
    }
    return z;
  };
  // 画布按 turtle.setup(2R+50) 固定比例，原点在中心；不按山高自适应缩放
  const half = R + 25;
  const sc = Math.min(W, H) / (2 * half);
  const sx = x => W / 2 + x * sc;
  const sy = y => H / 2 - y * sc;
  const rgb = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255);
  const parts = [];
  for (let Y = Ri; Y >= -Ri; Y -= Si) {
    const pts = [];
    for (let X = -Ri; X <= Ri; X++) {
      if (Math.hypot(X, Y) > Ri) continue;
      pts.push([X, heightAt(X, Y) - Ri]);
    }
    if (!pts.length) continue;
    const f = (Ri - Y) / (2 * Ri);
    const fill = hex(rgb[0] * f, rgb[1] * f, rgb[2] * f);
    let d = 'M' + sx(pts[0][0]).toFixed(1) + ' ' + sy(pts[0][1]).toFixed(1);
    for (let i = 1; i < pts.length; i++) d += 'L' + sx(pts[i][0]).toFixed(1) + ' ' + sy(pts[i][1]).toFixed(1);
    d += 'L' + sx(pts[pts.length - 1][0]).toFixed(1) + ' ' + sy(-Ri).toFixed(1)
      + 'L' + sx(pts[0][0]).toFixed(1) + ' ' + sy(-Ri).toFixed(1) + 'Z';
    parts.push('<path d="' + d + '" fill="' + fill + '" stroke="none"/>');
  }
  return { vw: W, vh: H, body: parts.join('') };
}

/** image31.jpeg：多峰、亮绿 */
export const mountainA = () => mountainFig({ W: 166, H: 166, points: 10, depth: 2, eta: 1, seed: 138, theta: 0, slope: 30, color: '#00C000' });
/** image32.jpeg：单峰、青绿 */
export const mountainB = () => mountainFig({ W: 164, H: 164, points: 100, depth: 1, eta: 0.9, seed: 82, theta: Math.PI / 2, slope: 25, color: '#00C15C' });
/** image33.png：深绿、陡峭 */
export const mountainC = () => mountainFig({ W: 166, H: 166, points: 100, depth: 1, eta: 1, seed: 83, theta: Math.PI, slope: 50, color: '#009800' });
