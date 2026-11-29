// 2-5 图 3：五种平均数之间的关系（替换原稿的 AI 星形图）。
// 版式：顶部幂平均通式，向下引一条横杆，四个刻度对应 p = -1 / 0 / 1 / 2，
// 每格给出该 p 下的平均数与常用记号；底部给出大小链。
// 式子在 HTML 里交给 KaTeX（分式、根号、上下标），整块用 foreignObject 嵌进 SVG，
// 这样仍走 figures.js 的图号 / 图注流程。
export const meanMap = () => {
  const vw = 374;   // 5.2 in
  const vh = 158;
  const body = [
    '<foreignObject x="0" y="0" width="' + vw + '" height="' + vh + '">',
    '<div xmlns="http://www.w3.org/1999/xhtml" class="mm">',
    '  <div class="mm-top">',
    '    <span class="mm-tag">通式</span>',
    '    <span class="math inline">M_p=\\left(\\dfrac{\\sum x_i^{p}}{n}\\right)^{\\frac{1}{p}}</span>',
    '  </div>',
    '  <div class="mm-stem"></div>',
    '  <div class="mm-row">',
    '    <div class="mm-cell"><span class="mm-p">p = −1</span><span class="mm-name">调和平均 <b>H</b></span>',
    '      <span class="mm-f"><span class="math inline">H=\\dfrac{n}{\\sum \\frac{1}{x_i}}</span></span></div>',
    '    <div class="mm-cell"><span class="mm-p">p → 0</span><span class="mm-name">几何平均 <b>G</b></span>',
    '      <span class="mm-f"><span class="math inline">G=\\sqrt[n]{x_1x_2\\cdots x_n}</span></span></div>',
    '    <div class="mm-cell"><span class="mm-p">p = 1</span><span class="mm-name">算术平均 <b>A</b></span>',
    '      <span class="mm-f"><span class="math inline">A=\\dfrac{\\sum x_i}{n}</span></span></div>',
    '    <div class="mm-cell"><span class="mm-p">p = 2</span><span class="mm-name">平方平均 <b>Q</b></span>',
    '      <span class="mm-f"><span class="math inline">Q=\\sqrt{\\dfrac{\\sum x_i^{2}}{n}}</span></span></div>',
    '  </div>',
    '  <div class="mm-foot"><span class="math inline">H\\le G\\le A\\le Q</span></div>',
    '</div>',
    '</foreignObject>',
  ].join('\n');
  return { vw, vh, body };
};