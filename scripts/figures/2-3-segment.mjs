// 2-3　线段二等分（原文：2 个 ½a）
import { C, T, M, line, r2 } from './svg.mjs';

export function fig23seg() {
  const W = 148, H = 49;  // ½a 用分式排，比原来的单行 ½ 高，vh 留够
  let s = '';
  const xa = 4, xb = 96, mid = 50;
  // 上：整体 a
  s += line(xa, 9, xb, 9, 0.7, C.k70);
  s += line(xa, 5.5, xa, 12.5, 0.7, C.k70) + line(xb, 5.5, xb, 12.5, 0.7, C.k70);
  s += M(xb + 4, 9, 'a', { size: 6.6, anchor: 'start' });
  // 下：二等分
  s += line(xa, 27, xb, 27, 0.7, C.k70);
  s += line(xa, 23.5, xa, 30.5, 0.7, C.k70) + line(xb, 23.5, xb, 30.5, 0.7, C.k70);
  s += line(mid, 23.5, mid, 30.5, 0.75, C.blueDeep);
  s += `<path d="M${xa} 31v2.6h${mid - xa}V31" fill="none" stroke="${C.k70}" stroke-width="0.5"/>`;
  s += M((xa + mid) / 2, 42, '\\tfrac{1}{2}a', { size: 6.4 });
  return { vw: W, vh: H, body: s };
}