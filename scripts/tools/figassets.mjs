// 单独跑图资产缓存：node scripts/tools/figassets.mjs [--force] [--only 名字]
// 构建时由 scripts/build.mjs 自动调用（--no-figs 可跳过）。
import { ensureAssets, ASSETS } from '../figures/assets.mjs';

const force = process.argv.includes('--force');
const i = process.argv.indexOf('--only');
const only = i >= 0 ? [process.argv[i + 1]] : null;
if (only && !ASSETS.some(a => a.name === only[0])) {
  throw new Error('没有这张图：' + only[0] + '；可选：' + ASSETS.map(a => a.name).join(', '));
}
ensureAssets({ force, only });
