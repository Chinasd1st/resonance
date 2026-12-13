// 书末彩蛋（E-1 食堂问答 / E-2 萃萃老师）：不编入章节、不进目录，附在第二章之后。
// 文字仍以 docs/E-*.docx 为准，pandoc 转出 build/html/E-*.html；这里只做版式：
// 一个「彩蛋」分节头 + 每篇自己的标题 + 问答（问句 = 以「？」收尾、且不以引号开头的段落）。
// 问答按 .pair 成对包起来并 break-inside: avoid，避免问句留在页底、答句翻到下一页。
import fs from 'node:fs';
import { B } from '../lib/path.mjs';
import { esc, pad } from '../lib/html.mjs';

/** 定位用：这两篇不在目录里，Chrome 不为它们生成命名目标，改在正文里查首句 */
export const EGG_PROBE = { 'E-1': '食堂有多少厨师', 'E-2': '你眼中的学生处主任' };

// 食堂问答是 8 组短问答，排双栏；萃萃老师是长文，单栏
const COLS = { 'E-1': 2, 'E-2': 1 };

function paragraphs(id) {
  const html = fs.readFileSync(B(`html/${id}.html`), 'utf8');
  return [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)]
    .map(m => m[1].replace(/\s*\n\s*/g, ' ').trim())
    .filter(t => t && t !== '&nbsp;');
}

const plain = h => h.replace(/<[^>]+>/g, '');
const isQuestion = h => /？\s*$/.test(plain(h)) && !/^[“"]/.test(plain(h).trim());

// 作者有时把「问？答。」并成一段。整段当答句会把问题连答案一起塞进答句样式，
// 所以段内只有一个问号、问号不在段末、问号左边是纯问句（无引号冒号、够短）时，
// 就在问号处拆成问句与答句；多个问号的段落（开篇那种排比反问）不动。
function splitInlineQA(list) {
  const out = [];
  for (const h of list) {
    const t = plain(h);
    const i = t.indexOf('？');
    const n = t.split('？').length - 1;
    if (!h.includes('<') && n === 1 && i > 0 && i < t.length - 1 && i <= 40
        && !/[“”「」：:]/.test(t.slice(0, i))) {
      out.push(h.slice(0, i + 1).trim(), h.slice(i + 1).trim());
    } else {
      out.push(h);
    }
  }
  return out;
}

function qaBlocks(list) {
  const out = [];
  let cur = null;
  for (const p of list) {
    if (isQuestion(p)) {
      if (cur) out.push(cur);
      cur = { q: p, as: [] };
    } else if (cur) {
      cur.as.push(p);
    } else {
      out.push({ lead: p });
    }
  }
  if (cur) out.push(cur);
  return out.map(b => {
    if (b.lead !== undefined) {
      const quote = /^[“"]/.test(plain(b.lead).trim());
      return `<p class="${quote ? 'say' : 'a'}">${b.lead}</p>`;
    }
    return `<div class="pair"><p class="q">${b.q}</p>${
      b.as.map(a => `<p class="${/^[“"]/.test(plain(a).trim()) ? 'say' : 'a'}">${a}</p>`).join('')
    }</div>`;
  }).join('\n');
}

export function eggSection(eggs) {
  return eggs.map((a, i) => {
    const cols = COLS[a.id] || 1;
    return `
  <section class="eggs" id="a-${a.id}" data-egg="${a.id}">
    ${i === 0 ? `<div class="sec">
      <div class="k">EASTER EGGS</div>
      <div class="t">彩蛋</div>
      <i class="rule"></i>
    </div>` : ''}
    <header class="head">
      <div class="k">EASTER EGG ${pad(a.seq)} / ${pad(eggs.length)}</div>
      <h1>${esc(a.title).replace(/\n/g, '<br/>')}</h1>
      ${a.subtitle ? `<p class="sub">——${esc(a.subtitle)}</p>` : ''}
    </header>
    <div class="qa${cols === 2 ? ' two' : ''}">${qaBlocks(splitInlineQA(paragraphs(a.id)))}</div>
    ${Array.isArray(a.credits) && a.credits.length ? `<div class="credits">${
      a.credits.map(c => `<p class="row"><span class="k">${esc(c.k)}</span><span class="v">${esc(c.v)}</span></p>`).join('')
    }</div>` : ''}
  </section>`;
  }).join('');
}
