// 需要跑 python 渲染的插图资产清单（走 lib/imgcache.mjs 的哈希缓存）。
// 进程内的内联 SVG（scripts/figures/*.mjs）不需要缓存：几毫秒的纯计算，进版时随 Chrome 一起光栅。
import { at } from '../lib/path.mjs';
import { renderImage, setForce } from '../lib/imgcache.mjs';

const BZ_DEPS = ['scripts/figures/py/bz_exact.py', 'fonts/GSF-Text-Regular.ttf'];

export const ASSETS = [
  {
    name: '2-11-bz-flow-9',
    out: 'assets/articles/2-11-bz-flow-9.png',
    deps: BZ_DEPS,
    params: { a: 240, init: 500, steps: 40, seed: 20261128, d: 2, view: 240, tick: 100 },
  },
  {
    name: '2-11-bz-flow-10',
    out: 'assets/articles/2-11-bz-flow-10.png',
    deps: BZ_DEPS,
    params: { a: 720, init: 2000, steps: 500, seed: 20261129, d: 2, view: 360, tick: 100 },
  },
];

const argOf = p => Object.entries(p).flatMap(([k, v]) => ['--' + k, String(v)]);

/** 校验并补渲插图资产；返回本次重渲的张数 */
export function ensureAssets({ force = false, only = null } = {}) {
  const list = only ? ASSETS.filter(a => only.includes(a.name)) : ASSETS;
  setForce(force);
  let n = 0;
  try {
    for (const a of list) {
      const out = at(a.out);
      if (renderImage({
        name: a.name, script: 'figures/py/bz_flow_png.py', payload: a.params,
        args: [...argOf(a.params), '--out', out], out, inputs: a.deps,
      })) n++;
    }
  } finally {
    setForce(false);
  }
  console.log('figs: ' + n + ' 张重渲，' + (list.length - n) + ' 张跳过');
  return n;
}
