// 全项目位图产物的输入哈希缓存。
//
// 每张由 python 生成的图（章扉页、篇目跨页底图、正扉页光球、封面试排、
// 以及 scripts/figures/py 下的图）都通过 renderImage() 出图：
//   输入哈希 = 生成脚本内容 + 参数 JSON + 参数里引用到的所有文件（照片/字体…）
//   产物哈希 = 输出文件的 sha256
// 构建时哈希没变、产物也在且没被改过 → 直接跳过，不启动 python；
// 任一不符 → 只重渲这一张。缓存写在 build/imgcache.json（build/ 不入库）。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, SCRIPT, B } from './path.mjs';
import { runPy } from './run.mjs';

const CACHE = B('imgcache.json');
const VERSION = 1;
let FORCE = false;

/** 全局强制重渲（CLI --force 用） */
export const setForce = on => { FORCE = !!on; };

const sha = buf => crypto.createHash('sha256').update(buf).digest('hex');
const fileHash = abs => sha(fs.readFileSync(abs));

function load() {
  try {
    const j = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
    if (j.version !== VERSION) return { version: VERSION, images: {} };
    return j;
  } catch (e) {
    if (e.code !== 'ENOENT') console.warn('imgcache 读不了，按首次构建处理：' + e.message);
    return { version: VERSION, images: {} };
  }
}

/** 递归找出参数里所有「指向已存在文件」的字符串（照片、字体、前一版中间图…） */
function collectFiles(v, out = new Set()) {
  if (typeof v === 'string') {
    if (v.length > 1 && !v.includes('\n') && fs.existsSync(v)) {
      try { if (fs.statSync(v).isFile()) out.add(path.resolve(v)); } catch { /* ignore */ }
    }
  } else if (Array.isArray(v)) {
    for (const x of v) collectFiles(x, out);
  } else if (v && typeof v === 'object') {
    for (const x of Object.values(v)) collectFiles(x, out);
  }
  return out;
}

function inputHash({ name, script, payload, out, inputs }) {
  const h = crypto.createHash('sha256');
  h.update('v' + VERSION + '|' + name + '|' + path.resolve(out) + '|' + script + '|');
  h.update(JSON.stringify(payload === undefined ? null : payload));
  h.update('|script|' + fs.readFileSync(SCRIPT(script)));
  const deps = new Set([...inputs].map(p => path.resolve(p)));
  for (const f of collectFiles(payload)) deps.add(f);
  for (const f of [...deps].sort()) {
    if (!fs.existsSync(f)) throw new Error('图片 ' + name + ' 的输入缺失：' + f);
    h.update('|' + path.relative(ROOT, f) + '|' + fileHash(f));
  }
  return h.digest('hex');
}

/**
 * 出一张位图（必要时才真跑 python）。
 * @param {object} o
 * @param {string} o.name      缓存键（唯一，如 "art/1-1-photo"、"chapters/ch-1"）
 * @param {string} o.script    相对 scripts/ 的生成脚本
 * @param {any}    [o.payload] 参数；给了 specPath 就写成 json
 * @param {string} [o.specPath] spec json 的绝对路径
 * @param {string[]} o.args    python 参数
 * @param {string} o.out       产物绝对路径
 * @param {string[]} [o.inputs] payload 里没有、但脚本会读的输入文件
 * @returns {boolean} 是否真的重渲了
 */
export function renderImage({ name, script, payload, specPath, args, out, inputs = [] }) {
  const cache = load();
  if (specPath) {
    fs.mkdirSync(path.dirname(specPath), { recursive: true });
    fs.writeFileSync(specPath, JSON.stringify(payload));
  }
  const want = inputHash({ name, script, payload, out, inputs });
  const old = cache.images[name];
  const outHash = fs.existsSync(out) ? fileHash(out) : null;

  if (!FORCE && old && old.hash === want && outHash && old.outHash === outHash) return false;

  const why = FORCE ? '--force'
    : !old ? '首次记录'
      : !outHash ? '产物缺失'
        : old.outHash !== outHash ? '产物被改动'
          : '脚本或参数变了';
  const t0 = Date.now();
  fs.mkdirSync(path.dirname(out), { recursive: true });
  runPy(script, ...args);
  if (!fs.existsSync(out)) throw new Error('图片渲染后没有产物：' + out);
  cache.images[name] = {
    hash: want, out: path.relative(ROOT, out), outHash: fileHash(out),
    builtAt: new Date().toISOString(), ms: Date.now() - t0, why,
  };
  fs.mkdirSync(path.dirname(CACHE), { recursive: true });
  fs.writeFileSync(CACHE, JSON.stringify(cache, null, 2) + '\n');
  console.log('img: ' + name + ' ← ' + why + '（' + ((Date.now() - t0) / 1000).toFixed(1) + ' s）');
  return true;
}
