// 序言页：封面、封二、正扉页、版权页、目录（两页）、主编序（两页）；书末的封底由 backCover() 生成。
// 页序（右页奇数）：1 封面 · 2 封二 · 3 正扉页 · 4 版权页 ii · 5–6 目录 iii–iv · 7–8 主编序 v–vi · 9 第一章。
// 前置页保持 8 页（偶数），第一章仍从右页起，后面所有跨页的左右不变。
// 页码不在正文层写死——目录页码由 build.mjs 第二遍打印前回填（.pn[data-target]）。
// 封面 / 封底直接用根目录 cover.png / back.png 的成品图（文字已在图里），正文层不再排字。
import { CHAPTERS, CLUBS, ISSUE, COPY, clubVar } from '../config/issue.mjs';
import { TITLE_GRID } from '../config/geometry.mjs';
import { ART_PHOTO, CH_PHOTO } from '../config/photos.mjs';
import { ccLine, ccMarks } from './cc.mjs';
import { EDITORIAL } from './editorial.mjs';
import { esc, pad } from '../lib/html.mjs';

const CLUB_LIST = ['music', 'chem', 'philo', 'news', 'math'];
const [SEASON, YEAR] = ISSUE.en.split(' ');

export function frontMatter(articles) {
  const legend = [...CLUB_LIST, 'open'].map(c =>
    `<div><i style="background:${clubVar(c)}"></i><b>${CLUBS[c].en}</b><span>${CLUBS[c].cn}</span></div>`).join('');
  const clubsList = CLUB_LIST.map(c => `<li>${CLUBS[c].cn}</li>`).join('');   // 正扉页底边：纯白字，× 分隔
  const tocCh = ch => {
    const items = articles.filter(a => a.ch === ch).map(a => `
      <a class="toc-item" href="#a-${a.id}">
        <span class="n">${pad(a.seq)}</span>
        <span class="t">${esc(a.title)}${a.author ? `<small>${esc(a.author)}${a.author_note && a.author_note !== '化名' ? ' · ' + esc(a.author_note) : ''}</small>` : ''}</span>
        <span class="c">${a.clubs.map(c => `<i style="background:${clubVar(c)}"></i>`).join('')}</span>
        <span class="pn" data-target="a-${a.id}">—</span>
      </a>`).join('');
    return `<div class="toc-chapter"><a class="ch" href="#ch-${ch}" style="color:inherit;text-decoration:none"><span class="n">${pad(ch)}</span><span class="nm">${CHAPTERS[ch].cn}<span>${CHAPTERS[ch].en}</span></span></a>${items}</div>`;
  };
  return `
  <div class="page fm fm-cover" id="fm-cover"></div>
  <div class="page fm fm-ifc" id="fm-ifc"></div>
  <div class="page fm fm-title" id="fm-3">
    <div class="wm" aria-label="RESONANCE">${TITLE_GRID.map(([ch, c, r]) => `<i class="${ch === 'O' ? 'o' : ''}" style="left:calc(${c} * var(--wm-step));top:calc(${r} * var(--wm-row))">${ch}</i>`).join('')}</div>
    <div class="cn">共鸣</div>
    <div class="tl">${COPY.tagline}</div>
    <div class="issue"><b>${YEAR}</b><i></i><span>${SEASON}</span></div>
    <div class="vr">浙江省桐乡市高级中学　${CLUB_LIST.map(c => CLUBS[c].cn).join(' · ')}　联袂出品</div>
    <div class="vl">STUDENT JOURNAL　·　${COPY.manifesto.cn}</div>
    <ul class="clubs">${clubsList}</ul>
  </div>
  <div class="page fm fm-colophon" id="fm-4">
    <div class="block">
      <h4>COLOPHON / 版权信息</h4>
      <!-- 著录与图片来源共用一张 dl：同一个 56 pt 标签列、同一套字号行距。
           许可不再写成「CC BY-SA 4.0」文字，改为官方图标 + 版本号（cc.mjs 的 ccLine）。 -->
      <dl>
        <dt>刊名</dt><dd>共鸣（RESONANCE）</dd>
        <dt>出品</dt><dd>浙江省桐乡市高级中学<br>音乐社 × 化学社 × 哲学社 × 新闻社 × 数学社</dd>
        <dt>主编</dt><dd>许恺颉</dd>
        <dt>指导老师</dt><dd>陆佳瑜</dd>
        <dt>编者</dt><dd>章茹涵、陈安浙、吴嘉成、钱东成、夏宁</dd>
        <dt>美术</dt><dd>宋静弘</dd>
        <dt>排版</dt><dd>赵奕辉（@Silentnrtx）<br>高楚轩</dd>
        <dt>印务</dt><dd>章茹涵</dd>
        <dt>开本</dt><dd>A4（210 × 297 mm）</dd>
        <dt class="grp">封面 · 封底</dt>
        <dt>摄影</dt><dd>Kseniia Ilinykh（unsplash.com）</dd>
        <dt class="grp">篇目配图</dt>
        ${Object.keys(ART_PHOTO).map(id => {
          // 用当前印刷篇序而不是稿件 id：撤稿后篇序重排（1-3 变 02、1-6 变 05），
          // 印 id 会与目录、书眉上的编号对不上；带篇名是为免读者误以为 03/04 漏印
          const a = articles.find(x => x.id === id);
          const no = a ? pad(a.seq) : id;
          const title = a ? `《${esc(a.title)}》　` : '';
          return `<dt>${no}</dt><dd>${title}${esc(ART_PHOTO[id].credit)}，${ccLine(ART_PHOTO[id].lic)}${ART_PHOTO[id].note ? `<em>；${esc(ART_PHOTO[id].note)}</em>` : ''}</dd>`;
        }).join('')}
        <dt class="grp">章扉页照片</dt>
        ${Object.keys(CH_PHOTO).map(ch => `<dt>${pad(ch)}</dt><dd>${esc(CH_PHOTO[ch].credit)}，${ccLine(CH_PHOTO[ch].lic)}</dd>`).join('')}
        <dt class="grp">版式参考</dt>
        <dt>章节页</dt><dd>排版参考 X@_madebygray</dd>
        <dt class="grp">开源</dt>
        <dt>仓库</dt><dd class="repo">github.com/Chinasd1st/resonance</dd>
        <dt>代码</dt><dd>MIT License（构建脚本与版式代码）</dd>
      </dl>

      <div class="lic">
        <div class="lic-marks">${ccMarks()}</div>
        <div class="lic-text">
          <b>本刊文字与版式以 CC BY-NC-SA 4.0 授权</b>
          <span>署名—非商业性使用—相同方式共享 4.0 国际</span>
          <span class="lic-url">creativecommons.org/licenses/by-nc-sa/4.0</span>
        </div>
      </div>
      <p class="lic-note">封面配图、篇目配图与章扉页照片按各自原始许可单独授权，不受本条约束。</p>
    </div>
  </div>
  <div class="page fm fm-toc" id="fm-5">
    <div class="toc-head"><h2>CONTENTS</h2><div class="cn">目录</div><i class="spark"></i></div>
    <div class="toc-rule"></div>
    ${tocCh(1)}
    ${tocCh(2)}
    <div class="toc-after">
      <div class="toc-legend"><h5>CLUBS &amp; OPEN CALL<span>社团与公开征稿</span></h5><div class="legend">${legend}</div></div>
      <div class="toc-slogan">
        <div class="en">${COPY.manifesto.en}<i class="spark blue"></i></div>
        <div class="cn">${COPY.manifesto.cn}</div>
      </div>
    </div>
  </div>
  ${editorialPages()}`;
}

// 主编序：罗马 v–vi。整篇是一个连续块，由 Chrome 在两页之间自然断开——
// 第一页排到底，第二页续排到落款。早先按「每页一个 .page + 手工分组」排，两组各占半页，
// 第一页正文停在一半就换页，读起来像漏排；改成连续流后分页点落在文字中间，符合书刊惯例。
// 不用 .page 的 break-after：紧随其后的 .chapter-opener 自带 break-before，
// 两块都强制分页会多吐一张空白页。
function editorialPages() {
  const all = [...EDITORIAL.first, ...EDITORIAL.second];
  const para = all.map(p => `<p>${esc(p)}</p>`).join('\n');
  return `
  <div class="fm fm-editorial ed-flow" id="fm-ed-1">
    <div class="head">
      <div class="k">${esc(EDITORIAL.label)}</div>
      <h2 class="t">${esc(EDITORIAL.title)}</h2>
      <div class="en">${esc(EDITORIAL.en)}</div>
      <i class="rule"></i>
    </div>
    <div class="text">${para}</div>
    <div class="sign">${esc(EDITORIAL.sign)}</div>
  </div>`;
}

// 封底：落在偶数页（break-before: left）；文字已在 back.png 里，正文层留空。
// 末篇收在偶数页时 Chrome 会在前面补一张空页作封三。
export function backCover() {
  return `<div class="page fm fm-back" id="back-cover"></div>`;
}
