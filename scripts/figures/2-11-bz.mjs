// 2-11 BZ 波纹（BZ反应.波纹.py）的 SVG 版。参数按原程序：
// n=20, R=720, radius 50–300, omega 0.01–0.05, phi 0.05–0.1；调色板取 BZ.jpg 的 16 级。
// 画布 360×360，每格 1 用户单位 + crispEdges，缩到 2 in 仍是硬边。
const PAL = ['#F03500','#F03500','#F13300','#ED3300','#E23402','#D1380C','#BE3E1B','#B24C36',
  '#AE6A6B','#AF88A3','#A79AC8','#9D9DDB','#939BE4','#8F9BE3','#9099DE','#9196D8'];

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

function waveFig({ seed }) {
  const W = 360, R = 720, d = 4, n = 20;
  const rnd = prng(seed);
  const src = [];
  for (let i = 0; i < n; i++) {
    src.push({ x: (rnd() * 2 - 1) * R, y: (rnd() * 2 - 1) * R,
      r: 50 + rnd() * 250, w: 0.01 + rnd() * 0.04, ph: 0.05 + rnd() * 0.05 });
  }
  const bins = Array.from({ length: 16 }, () => '');
  // 源坐标 [-720,720] → [0,360]，每格 1 单位
  for (let gy = 0; gy < W; gy++) {
    const y = -R + gy * d + d / 2;
    for (let gx = 0; gx < W; gx++) {
      const x = -R + gx * d + d / 2;
      let col = -1;
      for (const s of src) {
        const dx = x - s.x, dy = y - s.y;
        if (dx * dx + dy * dy >= s.r * s.r) continue;
        const f = Math.sin(s.w * Math.hypot(dx, dy) + s.ph);
        if (f > 0.25) col = Math.min(15, Math.floor((f % 1) * 16));
      }
      if (col < 0) continue;
      bins[col] += 'M' + gx + ' ' + gy + 'h1v1h-1z';
    }
  }
  const parts = ['<rect width="360" height="360" fill="' + PAL[0] + '" shape-rendering="crispEdges"/>'];
  for (let i = 1; i < 16; i++) if (bins[i]) {
    parts.push('<path d="' + bins[i] + '" fill="' + PAL[i] + '" shape-rendering="crispEdges"/>');
  }
  return { vw: 360, vh: 360, body: parts.join('') };
}

export const bzWaveA = () => waveFig({ seed: 20261114 });
export const bzWaveB = () => waveFig({ seed: 20261115 });
