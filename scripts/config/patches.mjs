// 每篇稿件的补丁表。这一层是**内容校对**，每期都会重写；
// 装配机制（content/article.mjs）跨期不变，两者刻意分开。
//
// 顺序有语义，见 content/article.mjs 的 applyPatches：
//   换图 → 改宽 → 绕排开关 → 挪锚 → 改字 → 图号引用 → 公式卡 → SVG 重绘
// 所有键都写作 "<篇号>/<图片文件名>"，与 build/media/<篇号>/media/<文件名> 对齐。

import { ccLine } from '../content/cc.mjs';

// 2-10 八图图版的逐图授权：与图片一一对应，图标同版权页
const NATURE_CREDITS = [
  ['图1', 'James St. John', 'by-2.0'],
  ['图2', 'Ivar Leidus', 'by-sa-4.0'],
  ['图3', 'NASA（ISS-26）', 'pd'],
  ['图4', 'ESO / T. Preibisch', 'by-4.0'],
  ['图5', 'Dschwen', 'by-sa-3.0'],
  ['图6', 'Didier Descouens', 'by-sa-3.0'],
  ['图7', 'Alexey Kljatov', 'by-sa-4.0'],
  ['图8', 'Caitriana Nicholson', 'by-sa-2.0'],
].map(([n, who, lic]) => `<p><span class="cn">${n}</span> ${who}，${ccLine(lic)}</p>`).join('\n');

// 2-5 洛必达肖像的授权：CC 图标 + 版本，作为图注的 data-credit 注入（引号转义后放进属性）
const LH_CREDIT_ATTR = ('　' + ccLine('by-4.0')).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

// 2-4 贝克莱肖像：公有领域（作者 1751 年去世），摹本来自 Google Art Project / NPG
const PD_CREDIT_ATTR = ('　National Portrait Gallery / Google Art Project ' + ccLine('pd'))
  .replace(/&/g, '&amp;').replace(/"/g, '&quot;');

// 另行替换的插图：{ 篇号: { 原文件名: { src, alt(图注) } } }
// 原图是带「百度百科」水印的截图，换成 Google Art Project 的斯米尔伯特原作
export const SWAP_IMG = {
  '2-4': {
    'image1.png': { src: '../assets/berkeley.jpg', alt: '乔治·贝克莱主教（绘于1720年代末）' },
  },
};

// 个别插图按需重设原稿宽度（英寸）。值为 [宽, 高]，必须成对比缩放：
// 只改 width 会把图纵向拉长（原稿的 height 写在行内样式里）
export const FIG_W = {
  '2-2': { 'image1.png': [5.5, 3.924] },
  // 2-5 图 3：AI 星形图换成五平均数关系图，横向铺开才能放下四列式子
  '2-5': { 'image2.jpeg': 5.2 },
  // 2-3：三张右绕排图收窄让正文回宽；四联图限高 76pt 使整篇回到三页
  '2-3': {
    'image1.jpeg': [1.85, 1.407],
    'image2.png': [2.15, 1.397],
    'image3.png': [2.05, 0.55],
    'image2.jpeg': [1.3868, 1.0556],
    'image4.jpeg': [1.077, 1.0556],
    'image5.jpeg': [1.0556, 1.0556],
  },
};

// pandoc 转换丢段的地方在这里补回来：docx 里那段正文前面挂着一个「图注文本框」，
// 转换器只把文本框里的字（谢尔宾斯基三角形）单独提成一段，整段正文被吞掉了
export const TEXT_FIX = {
  // 公式内部（OMML）在 docx 里改不了文字，只能在 LaTeX 层修；下列条目同时标注了对应审校条
  '2-2': [
    // 两条定律本该同级：把（1）也纳入同一有序列表，去掉手写「（1）（2）」，
    // 并让「第三章」标题从列表项里退出来（pandoc 原来把它一起吞了）
    [
      String.raw`<p>（1）韦伯—费希纳对数定律</p>
<p><span class="math display">S = k \bullet ln(\frac{I}{I_{0}})</span></p>
<p><span class="math display">k = \frac{\Delta I}{I}</span></p>
<p>其中<span class="math inline">S</span>为主观感知强度，<span class="math inline">I_{0}</span>为刚好能被感知到的最小刺激强度，<span class="math inline">I</span>为当前刺激强度，<span class="math inline">k</span>为韦伯常数，只和感官有关，<span class="math inline">\Delta I</span>为刚好能被察觉到的刺激变化量。</p>
<ol start="2" type="1">
<li><p>（2）史蒂文斯幂定律</p>
<p><span class="math display">S = k \bullet I^{n}</span></p>
<p>其中<span class="math inline">S</span>为主观感知强度，<span class="math inline">I</span>为当前刺激强度，<span class="math inline">n</span>为对应感官的幂指数。</p>
<p>（注：这些公式只在中等强度刺激时才有效）</p>
<p><strong>第三章：程序模拟</strong></p></li>
</ol>`,
      String.raw`<ol>
<li><p>韦伯—费希纳对数定律</p>
<p><span class="math display">S = k \bullet ln(\frac{I}{I_{0}})</span></p>
<p><span class="math display">k = \frac{\Delta I}{I}</span></p>
<p>其中<span class="math inline">S</span>为主观感知强度，<span class="math inline">I_{0}</span>为刚好能被感知到的最小刺激强度，<span class="math inline">I</span>为当前刺激强度，<span class="math inline">k</span>为韦伯常数，只和感官有关，<span class="math inline">\Delta I</span>为刚好能被察觉到的刺激变化量。</p></li>
<li><p>史蒂文斯幂定律</p>
<p><span class="math display">S = k \bullet I^{n}</span></p>
<p>其中<span class="math inline">S</span>为主观感知强度，<span class="math inline">I</span>为当前刺激强度，<span class="math inline">n</span>为对应感官的幂指数。</p>
<p>（注：这些公式只在中等强度刺激时才有效）</p></li>
</ol>
<p><strong>第三章：程序模拟</strong></p>`,
    ],
    // 130：点乘写作 \bullet（项目符号），数学上应为 \cdot；顺带把 ln 改成正体
    [
      String.raw`S = k \bullet ln(\frac{I}{I_{0}})`,
      String.raw`S = k \cdot \ln\left(\frac{I}{I_{0}}\right)`,
    ],
    // 134：同上
    [
      String.raw`S = k \bullet I^{n}`,
      String.raw`S = c \cdot I^{n}`,
    ],
    // 140：斯特林公式原写作等式，左右同含 n 不成立；应为渐近等价
    [
      String.raw`n! = \lim_{n \rightarrow \infty}{\sqrt{2\pi n}{(\frac{n}{e})}^{n}}`,
      String.raw`n! \sim \sqrt{2\pi n}\left(\frac{n}{e}\right)^{n}\quad (n \to \infty)`,
    ],
    // 71：公式已改为渐近等价，原「其中 lim 表示极限」悬空，同步改写
    [
      String.raw`<p>其中<span class="math inline">\lim_{n \rightarrow \infty}</span>表示<span class="math inline">n</span>趋于无穷大时的极限。</p>`,
      String.raw`<p>其中<span class="math inline">\sim</span>表示两侧渐近等价，即当<span class="math inline">n</span>趋于无穷大时其比值趋于 1。</p>`,
    ],
    // 141：阶乘号误用全角「！」，公式内应为半角 !
    ['<span class="math inline">n！</span>', '<span class="math inline">n!</span>'],
    // 132：两个定义项之间该用分号，原为逗号
    ['为韦伯常数，只和感官有关，', '为韦伯分数，只和感官有关；'],
    // 70：史蒂文斯幂定律系数改用 c，与韦伯分数 k 区分，并补出处说明
    [
      String.raw`其中<span class="math inline">S</span>为主观感知强度，<span class="math inline">I</span>为当前刺激强度，<span class="math inline">n</span>为对应感官的幂指数。`,
      String.raw`其中<span class="math inline">S</span>为主观感知强度，<span class="math inline">I</span>为当前刺激强度，<span class="math inline">n</span>为对应感官的幂指数，<span class="math inline">c</span>为与单位选取有关的系数。`,
    ],
  ],
  // 插图重绘后配色改为全刊的蓝／橙，正文里的颜色描述随之同步
  '2-1': [
    [
      '红线表示自然对数函数，紫线是它的导数',
      '蓝线表示自然对数函数，橙线是它的导数',
    ],
    // 正文里的单变量原本是普通正文字体，与相邻的 KaTeX 公式不同源；
    // 统一改为行内公式，斜体、字距跟后面的 p＝m/(M+m) 一致
    [
      '称为厚度（p），新记忆数（m）、已有记忆数（M），则有',
      '称为厚度（<span class="math inline">p</span>），新记忆数（<span class="math inline">m</span>），'
      + '已有记忆数（<span class="math inline">M</span>）则有',
    ],
  ],
  // 2-4：贝克莱肖像补版权信息（John Smibert 绘，1727；公有领域）
  '2-4': [
    [
      '<img src="../assets/berkeley.jpg" alt="乔治·贝克莱主教（绘于1720年代末）" style="width:2.05in" />',
      '<img src="../assets/berkeley.jpg" alt="乔治·贝克莱主教（John Smibert 绘，1727）" style="width:2.05in"'
      + ' data-credit="' + PD_CREDIT_ATTR + '" />',
    ],
    // 173：公式外的照应语与句式——「类似于…这样的集合出现」改「…这类集合的出现」
    [
      String.raw`限制了类似于<span class="math inline">S = \{ x|x \notin x\}</span>这样的集合出现`,
      String.raw`限制了<span class="math inline">S = \{ x|x \notin x\}</span>这类集合的出现`,
    ],
    // 同句：「有了 ZFC 公理体系限制了…」缺逗号且「有…限制」不搭，去掉「有了」
    [
      String.raw`虽然后来有了<span class="math inline">ZFC</span>公理体系限制了`,
      String.raw`虽然后来<span class="math inline">ZFC</span>公理体系限制了`,
    ],
  ],
  // 2-5：洛必达肖像换成 Wellcome Collection 的高清线刻（Gérard Edelinck，1695）
  '2-5': [
    [
      '<p><img src="media/2-5/media/image2.png" style="width:2.38472in;height:2.90069in" alt="640" / data-float="1"></p>',
      '<p><img src="../assets/articles/2-5-lhopital.jpg" style="width:2.38472in;height:2.90069in"'
      + ' alt="洛必达侯爵　Gérard Edelinck 刻，1695　Wellcome Collection" data-credit="' + LH_CREDIT_ATTR + '" data-float="1" data-ref="image2.png" /></p>',
    ],
  ],
  // 2-6：文末参考文献（作者提供，GB/T 7714 顺序编码制）
  '2-6': [
    [
      '<p>所以，声音不是化学键的剪刀，也不是反应的点火器。它更像一只看不见的手：在液体里造气泡，在液面画驻波，在生物体里传振动和压力。化学世界未必听得见声音，却会被声音推着、搅着、塑形。</p>',
      '<p>所以，声音不是化学键的剪刀，也不是反应的点火器。它更像一只看不见的手：在液体里造气泡，在液面画驻波，在生物体里传振动和压力。化学世界未必听得见声音，却会被声音推着、搅着、塑形。</p>'
      + '\n<div class="refs">'
      + '\n<p class="refs-h">参考文献</p>'
      + '\n<p class="ref">[1] JIA M Y, ZHOU Y W, YANG J L, et al. Catalyst-free Ullmann coupling in aqueous microdroplets[J]. Nature Communications, 2025, 16(1): 7453. DOI: 10.1038/s41467-025-62706-w.</p>'
      + '\n<p class="ref">[2] DHASAIYAN P, GHOSH T, LEE H G, et al. Cascade reaction networks within audible sound induced transient domains in a solution[J]. Nature Communications, 2022, 13(1): 2372. DOI: 10.1038/s41467-022-30124-x.</p>'
      + '\n<p class="ref">[3] HWANG I, MUKHOPADHYAY R D, DHASAIYAN P, et al. Audible sound-controlled spatiotemporal patterns in out-of-equilibrium systems[J]. Nature Chemistry, 2020, 12(9): 808-813. DOI: 10.1038/s41557-020-0516-2.</p>'
      + '\n</div>',
    ],
  ],
  // 2-10：八张自然分形归位至「我们先来欣赏下面一组图片：」之后排成 2×4 图版；
  // 还原雪花 / 油滴 / 树木 / 群山各组图与「程序模拟：」「图片来源：」的真实先后顺序
  '2-10': [
    // 105：二阶导函数注释句语序错乱、句末多出一个 f(x)，按一阶导句式对齐
    [
      String.raw`为函数的二阶导函数<span class="math inline">f(x)</span>。`,
      String.raw`为函数<span class="math inline">f(x)</span>的二阶导函数。`,
    ],
    // 高斯曲率应记作 K：κ 留给曲线曲率与主曲率，否则「曲率」与「高斯曲率」两条注释撞名
    [
      String.raw`微分几何中描述曲面局部弯曲程度的内蕴几何量，一般用希腊字母<span class="math inline">\kappa</span>（kappa）表示。`,
      String.raw`微分几何中描述曲面局部弯曲程度的内蕴几何量，一般记为<span class="math inline">K</span>。`,
    ],
    [
      String.raw`<span class="math display">\kappa = \kappa_{1} \bullet \kappa_{2}</span>`,
      String.raw`<span class="math display">K = \kappa_{1} \cdot \kappa_{2}</span>`,
    ],
    [
      String.raw`其中<span class="math inline">\kappa</span>为高斯曲率，`,
      String.raw`其中<span class="math inline">K</span>为高斯曲率，`,
    ],
    ['<p>名词注释：</p>', '<p class="keepnext">名词注释：</p>'],
    [
      '<p><strong>雨花石</strong></p>\n<p><strong>雪花</strong></p>\n<p><strong>水晶</strong></p>'
      + '\n<p><strong>铋晶体</strong></p>\n<p><strong>星云</strong></p>\n<p><strong>萤石</strong></p>'
      + '\n<p><strong>潮汐树</strong></p>\n<p><strong>罗马花椰菜</strong></p>'
      + '\n<p><img src="media/2-10/media/image8.png" style="width:1.32917in;height:1.66597in" alt="ys" /></p>',
      '<p>有了非欧几何，我们可以扩展研究的对象，将平直的空间扩展到扭曲的空间。但这还远远不够。自然界的许多物体并非只有平直和弯曲之分。我们先来欣赏下面一组图片：</p>'
      // 八张自然分形：Wikimedia Commons 的高清原图，按 4:3 统一裁切，3+3+2 铺满版心
      + '\n<div class="plate nature">'
      + '<p><img src="../assets/articles/2-10-nature-1.jpg" style="width:2.17in;height:1.447in" alt="萤石" />'
      + '<img src="../assets/articles/2-10-nature-2.jpg" style="width:2.17in;height:1.447in" alt="罗马花椰菜" />'
      + '<img src="../assets/articles/2-10-nature-3.jpg" style="width:2.17in;height:1.447in" alt="潮汐树" /></p>'
      + '\n<p><img src="../assets/articles/2-10-nature-4.jpg" style="width:2.17in;height:1.447in" alt="星云" />'
      + '<img src="../assets/articles/2-10-nature-5.jpg" style="width:2.17in;height:1.447in" alt="铋晶体" />'
      + '<img src="../assets/articles/2-10-nature-6.jpg" style="width:2.17in;height:1.447in" alt="水晶" /></p>'
      + '\n<div class="row3"><p><img src="../assets/articles/2-10-nature-7.jpg" style="width:2.17in;height:1.447in" alt="雪花" />'
      + '<img src="../assets/articles/2-10-nature-8.jpg" style="width:2.17in;height:1.447in" alt="雨花石" /></p></div>'
      + '\n<div class="plate-cred">' + NATURE_CREDITS + '</div>'
      + '</div>',
    ],
    [
      '<p><strong>图片来源：网络</strong></p>'
      + '\n<p><img src="media/2-10/media/image12.jpeg" style="width:2.37986in;height:2.69097in" alt="正六边形——φ雪花" />'
      + '<img src="media/2-10/media/image13.jpeg" style="width:2.6in;height:2.71597in" alt="雪花分形.（2,108）" />'
      + '<img src="media/2-10/media/image14.png" style="width:2.41042in;height:2.79653in" alt="雪花分形.（1+pt·φ+1÷φ,192）" />程序模拟：</p>'
      + '\n<p><strong>图片来源：程序生成</strong></p>',
      // 摄影作品三张：Alexey Kljatov 的雪花微距（Instagram），替换原稿的低清网图
      '<p><img src="../assets/articles/2-10-snow-1.jpg" style="width:2.2in;height:2.73533in" alt="" />'
      + '<img src="../assets/articles/2-10-snow-2.jpg" style="width:2.2in;height:2.73438in" alt="" />'
      + '<img src="../assets/articles/2-10-snow-3.jpg" style="width:2.2in;height:2.93333in" alt="" /></p>'
      + '\n<p class="figsrc">图片：Alexey Kljatov（instagram.com/alexey_kljatov）</p>\n<p class="keepnext">程序模拟：</p>'
      + '\n<p><img src="media/2-10/media/image14.png" style="width:2.41042in;height:2.79653in" alt="雪花分形.（1+pt·φ+1÷φ,192）" />'
      + '<img src="media/2-10/media/image13.jpeg" style="width:2.6in;height:2.71597in" alt="雪花分形.（2,108）" />'
      + '<img src="media/2-10/media/image12.jpeg" style="width:2.37986in;height:2.69097in" alt="正六边形——φ雪花" /></p>'
      + '\n<p class="figsrc">图片来源：程序生成</p>',
    ],
    [
      '<img src="media/2-10/media/image15.png" style="width:2.98333in;height:2.51528in" alt="截图20261121222256" /><img src="media/2-10/media/image16.png" style="width:3.46181in;height:2.44306in" alt="截图20261121222229" />',
      // 油滴两图：Unsplash 的微距油泡（David Clode / Paweł Czerwiński），竖幅 2:3 满幅排
      '<img src="../assets/articles/2-10-oil-1.jpg" style="width:2.6in;height:3.9in" alt="" />'
      + '<img src="../assets/articles/2-10-oil-2.jpg" style="width:2.6in;height:3.9in" alt="" />',
    ],
    [
      '<p><strong>图片来源：网络</strong></p>\n<p>程序模拟：</p>',
      '<p class="figsrc">图片：David Clode、Paweł Czerwiński（Unsplash）</p>\n<p>程序模拟：</p>',
    ],
    [
      '<img src="media/2-10/media/image17.jpeg" style="width:2.21042in;height:2.21042in" alt="随机相切圆.填充.主颜色亮度渲染.嵌套.(50,2,0.3,1,1,255 192 0)" />'
      + '<img src="media/2-10/media/image18.jpeg" style="width:2.16181in;height:2.16181in" alt="随机相切圆.填充.坐标渲染.嵌套.(50,2,0.3)" />'
      + '<img src="media/2-10/media/image19.jpeg" style="width:2.19514in;height:2.19514in" alt="随机相切圆.填充.主颜色亮度渲染.(50,0.3,2.3,0,255 192 0)" />'
      + '<img src="media/2-10/media/image20.jpeg" style="width:2.24028in;height:2.24028in" alt="随机相切圆.填充.坐标渲染.(300,0.01)" />'
      + '<img src="media/2-10/media/image21.jpeg" style="width:2.25278in;height:2.25278in" alt="随机相切圆.填充.(150,1)" />',
      '<img src="media/2-10/media/image21.jpeg" style="width:2.25278in;height:2.25278in" alt="随机相切圆.填充.(150,1)" />'
      + '<img src="media/2-10/media/image20.jpeg" style="width:2.24028in;height:2.24028in" alt="随机相切圆.填充.坐标渲染.(300,0.01)" />'
      + '<img src="media/2-10/media/image19.jpeg" style="width:2.19514in;height:2.19514in" alt="随机相切圆.填充.主颜色亮度渲染.(50,0.3,2.3,0,255 192 0)" /></p>'
      + '\n<p><img src="media/2-10/media/image18.jpeg" style="width:2.16181in;height:2.16181in" alt="随机相切圆.填充.坐标渲染.嵌套.(50,2,0.3)" />'
      + '<img src="media/2-10/media/image17.jpeg" style="width:2.21042in;height:2.21042in" alt="随机相切圆.填充.主颜色亮度渲染.嵌套.(50,2,0.3,1,1,255 192 0)" />',
    ],
    [
      '<img src="media/2-10/media/image22.jpeg" style="width:1.31181in;height:1.75in" alt="4af92bdd8d6ec932cef595744018477e301" /><img src="media/2-10/media/image23.png" style="width:2.89653in;height:1.71944in" alt="截图20261122102307" />',
      // 树木两图：Unsplash（Luca Bravo 秋林 / Mykyta Martynenko 蕨叶），替换原稿的低清网图
      '<img src="../assets/articles/2-10-tree-1.jpg" style="width:2.9in;height:1.933in" alt="" />'
      + '<img src="../assets/articles/2-10-tree-2.jpg" style="width:1.5in;height:2in" alt="" />',
    ],
    [
      '<p><strong>图片来源：网络</strong></p>\n<p><img src="media/2-10/media/image24.png"',
      '<p class="figsrc">图片：Luca Bravo、Mykyta Martynenko（Unsplash）</p>\n<p><img src="media/2-10/media/image24.png"',
    ],
    ['</p>\n<p><img src="media/2-10/media/image27.jpeg"', '<img src="media/2-10/media/image27.jpeg"'],
    // 群山三图：Unsplash（Rohit Tandon / Gantavya Bhatt / Sam Ferrara），替换原稿的三张网图
    ['<p><img src="media/2-10/media/image29.png" style="width:1.99722in;height:1.57917in" alt="截图20261122140729" /><img src="media/2-10/media/image30.png" style="width:1.7125in;height:1.58056in" alt="截图20261122140916" /></p>',
      '<p>话不多说，直接看图像：</p>'
      + '\n<p><img src="../assets/articles/2-10-mtn-1.jpg" style="width:2.2in;height:1.467in" alt="" />'
      + '<img src="../assets/articles/2-10-mtn-2.jpg" style="width:2.2in;height:1.467in" alt="" />'
      + '<img src="../assets/articles/2-10-mtn-3.jpg" style="width:2.2in;height:1.467in" alt="" /></p>'],
    [
      '<p><strong>图片来源：网络</strong></p>\n<p><strong>图片来源：程序生成</strong></p>',
      '<p class="figsrc">图片：Rohit Tandon、Gantavya Bhatt、Sam Ferrara（Unsplash）</p>'
      + '\n<p><img src="media/2-10/media/image31.jpeg" style="width:2.53333in;height:2.53333in" alt="山峰模拟.半山.(10 2 1 0 30 (0 255 0))" />'
      + '<img src="media/2-10/media/image32.jpeg" style="width:2.41111in;height:2.41111in" alt="山峰模拟.半山.(100 1 0.9 π÷2 25 (0 193 92))" />'
      + '<img src="media/2-10/media/image33.png" style="width:2.42639in;height:2.42639in" alt="山峰模拟.半山.(100 1 1 π 50 (0 152 0))" /></p>'
      + '\n<p class="figsrc">图片来源：程序生成</p>',
    ],
    ['<p><strong>图片来源：程序生成</strong></p>', '<p class="figsrc">图片来源：程序生成</p>'],
  ],
  '2-11': [
    // 原稿的两节标题只是普通段落，升成 h3，才和 2-10 的小节同一层级
    ['<p>第一章：酸碱指示剂变色实验</p>', '<h3>第一章：酸碱指示剂变色实验</h3>'],
    ['<p>第二章：BZ反应现象模拟</p>', '<h3>第二章：BZ反应现象模拟</h3>'],
    // 开头两张烧杯图（image2 反应前紫、image1 反应后红）原稿浮动在步骤②旁，pandoc 却错吐在开头「注：」里
    ['<p><img src="media/2-11/media/image1.png" style="width:1.28542in;height:1.65069in" alt="截图20261114201547" /><img src="media/2-11/media/image2.png" style="width:1.20278in;height:1.65347in" alt="截图20261114201523" />注：分析软件为Python', '<p class="pnote">注：分析软件为Python'],
    [
      '<p><strong>反应前 反应后</strong></p>\n<p><strong>图片来源：网络</strong></p>',
      '<p>②用镊子夹取一小块干冰，放入配制好的酸碱指示剂中并观察现象（现象如右图）。</p>'
      + '\n<p><img src="media/2-11/media/image2.png" style="width:1.20278in;height:1.65347in" alt="" />'
      + '<img src="media/2-11/media/image1.png" style="width:1.28542in;height:1.65069in" alt="" /></p>'
      + '\n<p class="figlabel">反应前　反应后</p>\n<p class="figsrc">图片来源：网络</p>',
    ],
    // 番外实拍两图移至文字段之后
    [
      '<p><img src="media/2-11/media/image4.png" style="width:1.55486in;height:1.19444in" alt="截图20261114205627" />'
      + '<img src="media/2-11/media/image5.png" style="width:1.33681in;height:1.19028in" alt="截图20261114205643" /></p>'
      + '\n<p>番外：作者用紫葡萄皮提取了酸碱指示剂并用碱性洗洁精充当碱性物质做了变色实验，现象见右图。</p>'
      + '\n<p><strong>反应前 反应后</strong></p>\n<p><strong>图片来源：实拍</strong></p>',
      '<p>番外：作者用紫葡萄皮提取了酸碱指示剂并用碱性洗洁精充当碱性物质做了变色实验，现象见右图。</p>'
      + '\n<p><img src="media/2-11/media/image4.png" style="width:1.55486in;height:1.19444in" alt="" />'
      + '<img src="media/2-11/media/image5.png" style="width:1.33681in;height:1.19028in" alt="" /></p>'
      + '\n<p class="figlabel">反应前　反应后</p>\n<p class="figsrc">图片来源：实拍</p>',
    ],
    // BZ 反应改用 Meiji University 的实拍（National Geographic），单幅排在图后；
    // 原稿的两张网络截图（image8/image9）不再使用
    [
      '<p><img src="media/2-11/media/image8.png" style="width:2.17708in;height:2.27986in" alt="截图20261121205838" />BZ反应是一类著名的化学振荡反应，有许多不同的版本，下面以铈作催化剂时，丙二酸在稀硫酸水溶液中被溴酸盐氧化的反应为例，给出反应现象展示：</p>'
      + '\n<p><img src="media/2-11/media/image9.png" style="width:2.78472in;height:2.27639in" alt="截图20261121205838" /></p>',
      '<p>BZ反应是一类著名的化学振荡反应，有许多不同的版本，下面以铈作催化剂时，丙二酸在稀硫酸水溶液中被溴酸盐氧化的反应为例，给出反应现象展示：</p>'
      + '\n<p><img src="../assets/articles/2-11-bz.jpg" style="width:5.2in" alt="BZ 反应的靶形波" /></p>',
    ],
    // 图源：原稿写「图片来源：网络」，换成新图的授权说明
    [
      '<p><strong>图片来源：网络</strong></p>\n<p>下面给出程序对该反应现象的不准确模拟效果：</p>',
      '<p class="figsrc">图片：Meiji University（National Geographic）</p>\n<p>下面给出程序对该反应现象的不准确模拟效果：</p>',
    ],
    // 程序② 的「图片来源：程序生成」错排在图前，移到两图之后
    [
      '<p><strong>图片来源：程序生成</strong></p>\n<p>注：由于程序基于正弦函数',
      '<p><img src="media/2-11/media/image12.png" style="width:2.76597in;height:2.41111in" alt="" />'
      + '<img src="media/2-11/media/image13.png" style="width:2.92153in;height:2.39444in" alt="" /></p>'
      + '\n<p class="figsrc">图片来源：程序生成</p>'
      + '\n<p class="pnote">注：由于程序基于正弦函数',
    ],
    // 程序①的两张效果图改用 Python 源码的逐格原地模拟（bz_exact.py）渲染，
    // 300 ppi PNG；坐标轴贴住数据，图 10 只取中心 ±360。
    [
      '<img src="media/2-11/media/image10.jpeg" style="width:3.32431in;height:3.32431in" alt="bz 1" />',
      '<img src="../assets/articles/2-11-bz-flow-9.png" style="width:3.32431in;height:3.32431in" alt="" />',
    ],
    [
      '<img src="media/2-11/media/image11.jpeg" style="width:3.38958in;height:3.38958in" alt="截图20261101154407" />',
      '<img src="../assets/articles/2-11-bz-flow-10.png" style="width:3.38958in;height:3.38958in" alt="" />',
    ],
    // 清理临时截图文件名，使图注编号与同组其余图统一
    ['alt="C:/Users/Pi/Desktop/Video/碱 颜色变化 2(1).png碱 颜色变化 2(1)"', 'alt=""'],
    ['<p>实验原理：</p>', '<p class="keepnext">实验原理：</p>'],
    ['<p>颜色分析：</p>', '<p class="keepnext">颜色分析：</p>'],
    ['<p><strong>图片来源：程序生成</strong></p>', '<p class="figsrc">图片来源：程序生成</p>'],
    // 两处「注：」是图下的小注，不是文末注释块
    ['<p>注：每次渲染都取用一种规则', '<p class="pnote">注：每次渲染都取用一种规则'],
  ],
  // 1-7：正文写到「翻开笔记本」，紧跟一张爷爷的手稿内页；随文走，不占整页
  '1-7': [[
    '我已过世的爷爷。</p>',
    '我已过世的爷爷。</p>'
    + '\n<p><img src="../assets/articles/1-7-notebook.jpg" style="width:2.2in" alt="爷爷的笔记本内页" /></p>',
  ]],
  // 1-9：原稿分节号跳过了 2（1、3、4…），按连续序号重排。
  // 番外一标题下面那个单独成段的「：」已在源 docx 里删掉，不再需要补丁
  '1-9': [
    ['<p>3.</p>', '<p>2.</p>'],
    ['<p>4.</p>', '<p>3.</p>'],
    ['<p>5.</p>', '<p>4.</p>'],
    ['<p>6.</p>', '<p>5.</p>'],
    ['<p>7.</p>', '<p>6.</p>'],
  ],
  '2-3': [
    // 75：全角左括号在公式外、右括号却是半角，且 \ldots 写了两遍
    [
      String.raw`<em>（</em><span class="math inline">a_{1},a_{2},a_{3},\ldots\ldots,a_{n})</span>`,
      String.raw`<em>（</em><span class="math inline">a_{1},a_{2},a_{3},\ldots,a_{n}</span><em>）</em>`,
    ],
    // 74：以趋于 0 的 ε 作对数底数须限定 0<ε<1，并改成比值式
    [
      String.raw`D = - \lim_{\varepsilon \rightarrow 0}{\log_{\varepsilon}{N(\varepsilon)}}`,
      String.raw`D = \lim_{\varepsilon \rightarrow 0}{\frac{\log N(\varepsilon)}{\log (1/\varepsilon)}}\quad (0<\varepsilon<1)`,
    ],
    [
      String.raw`<span class="math inline">- \log_{\varepsilon}{N(\varepsilon)}</span>即为该分形的维度。`,
      String.raw`<span class="math inline">\frac{\log N(\varepsilon)}{\log (1/\varepsilon)}</span>即为该分形的维度。`,
    ],
    [
      '<p>谢尔宾斯基三角形</p>',
      '<p>分形（fractal），意为“破碎的图形”。如果一个图形在放大后得到的部分与图形整体相似（即自相似性），'
      + '那么这个图形即为狭义上的分形。[[fig:image1.jpeg]]为谢尔宾斯基三角形，蓝色边框圈出的部分与整体相似，'
      + '因此谢尔宾斯基三角形为分形。分形不仅有一种独特的美感，还有一些神奇的性质。'
      + '维度便是我们将探讨的，分形具有的神奇特性之一。</p>',
    ],
  ],
};

// 正文里对插图的指代（「上图」「右图」「这幅图」）一律改成带编号的「图 X」。
// 编号不写死：[[fig:文件名]] 交给 src/js/refs.js 按该篇实际的出图顺序解析
// （类似 LaTeX 的 \ref），增删、调序插图后引用自动跟着变，且排成蓝色强调
export const FIG_REF = {
  '2-1': [['在这幅图中，', '在[[fig:image1.jpeg]]中，']],
  '2-2': [['（上图最左、最右侧的直线）', '（[[fig:image1.png]]最左、最右侧的直线）']],
  '2-3': [['如上图可得：', '由[[fig:image3.png]]可得：']],
  '2-5': [
    ['（见右图）', '（见[[fig:image1.jpeg]]）'],
    // 肖像在版面上居中、正文另起，说「右边」既不对也不是坐标；改指图号
    ['认识右边这个人吗？', '认识[[fig:image2.png]]里的这个人吗？'],
  ],
  // 2-11 的两处「右图」都指一对「反应前／反应后」并置图，按出图顺序各给一个图号。
  // 这两处分别由 TEXT_FIX 补入与原文带入，所以要在 TEXT_FIX 之后处理（见 applyPatches 顺序）
  '2-11': [
    ['（现象如右图）', '（现象如[[fig:image2.png]]、[[fig:image1.png]]）'],
    ['现象见右图。', '现象见[[fig:image4.png]]、[[fig:image5.png]]。'],
  ],
};

// 竖幅肖像默认不绕排（绕排会把行宽挤窄，Chrome 把浮动图推到页顶时还会留空洞），
// 但单栏篇目里 60 mm 宽的肖像绕排后仍有 100 mm 行宽，值得省下近 80 mm 版面。
// 这里逐张点名，覆盖 src/js/figures.js「只绕横幅」的默认判断：1 = 强制绕排，0 = 不绕排
//   2-5 图3（四种平均数的星形示意）：方图默认会绕排，缩到 44% 栏宽后图里的 H/G/A/Q 标注认不出，
//   紧跟的 M_p 公式又放不进图侧、被推到图下，左边空出一块 → 改为按原稿尺寸居中出图
export const FIG_FLOAT = { '2-5/image2.png': 1, '2-5/image2.jpeg': 0, '2-11/image3.jpeg': 0 };

// 插图挪锚点：{ 篇号: [[图文件, 挪到哪一段之前（该段开头的原文片段）], …] }
// 浮动图挂在哪一段，就从哪一段的位置起排；挂点离页底太近时，整张图连同图注会被推到下一页顶，
// 而紧随其后的独立公式比图侧剩余行宽还宽、排不进图侧，只能落到图下，留下一个空洞。
//   2-5 洛必达肖像：原稿挂在「小明：0 啊……」，离页底只剩约 174 pt，放不下 208 pt 的图块，
//   跳页后第 43 页左上空出约 190 pt × 330 pt。改挂到公式之后「其中 f(x)、g(x) 均为函数」那段：
//   这段说明有十来行，正好贴着肖像排满，公式本身留在上一页底/本页顶通栏
//   2-5 图3：挪到 M_p 公式之后、结尾「初开天元……」之前，作为整篇的收束图
export const FIG_MOVE = {
  '2-5': [
    ['image2.png', '<p>其中<span class="math inline">f(x)'],
    ['image2.jpeg', '<p><strong>初开天元'],
  ],
};

// 重绘的矢量图本身画得很小（正方形四等分 155 pt、线段 148 pt），
// 绕排图默认按 44% 栏宽出图会再压到 105 pt，图内 6.8 pt 的 a / ½a 只剩 4.6 pt。
// 按篇指定绕排宽度上限：2-1 的宽函数图 56%，2-3 的两张几何图放到 70%
export const FIG_WRAP = {
  '2-1/image1.jpeg': 56,
  '2-3/image2.png': 70,
  '2-3/image3.png': 70,
  '2-8/image1.png': 70,
};

// 2-8 原稿那张手写笔记（三角恒等变换）不再画成 SVG 文字：SVG 里没有分式、根号，
// 只能写成「(tan α + tan β) / (1 − tan α tan β)」「(√3/2)」这种伪记号，字号一缩就成糊点。
// 改为直接排 HTML，公式交给 KaTeX（与正文同源），序号 ①–④ 做成带引线的小标题，推导按等号对齐。
export const TRIG_CARD = String.raw`<figure class="trigcard">
<div class="tc-head"><b>三角恒等变换</b><i>TRIG IDENTITIES</i><em>这不是英语吗？！</em></div>
<h4 class="tc-h"><span>①</span>和差公式</h4>
<p class="eq"><span class="math display">\begin{aligned}
\cos(\alpha-\beta)&amp;=\cos\alpha\cos\beta+\sin\alpha\sin\beta\\
\cos(\alpha+\beta)&amp;=\cos[\alpha-(-\beta)]\\
&amp;=\cos\alpha\cos(-\beta)+\sin\alpha\sin(-\beta)\\
&amp;=\cos\alpha\cos\beta-\sin\alpha\sin\beta\\
\sin(\alpha+\beta)&amp;=\sin\alpha\cos\beta+\cos\alpha\sin\beta\\
\sin(\alpha-\beta)&amp;=\sin\alpha\cos\beta-\cos\alpha\sin\beta
\end{aligned}</span></p>
<p class="tc-note">※ 余弦：正正，符号相反　　正弦：正余，符号相同</p>
<h4 class="tc-h"><span>②</span>用诱导公式推 sin(α+β)</h4>
<p class="eq"><span class="math display">\begin{aligned}
\cos\left(\tfrac{\pi}{2}-(\alpha+\beta)\right)&amp;=\cos\left[\left(\tfrac{\pi}{2}-\alpha\right)-\beta\right]\\
&amp;=\cos\left(\tfrac{\pi}{2}-\alpha\right)\cos\beta+\sin\left(\tfrac{\pi}{2}-\alpha\right)\sin\beta\\
&amp;=\sin\alpha\cos\beta+\cos\alpha\sin\beta
\end{aligned}</span></p>
<h4 class="tc-h"><span>③</span>和差化积</h4>
<p class="eq"><span class="math display">\begin{aligned}
\tan(\alpha+\beta)&amp;=\dfrac{\tan\alpha+\tan\beta}{1-\tan\alpha\tan\beta}\\[4pt]
\tan(\alpha-\beta)&amp;=\dfrac{\tan\alpha-\tan\beta}{1+\tan\alpha\tan\beta}
\end{aligned}</span></p>
<p class="tc-note">※ 由 <span class="math inline">\tan={\sin}/{\cos}</span>，上下同除 <span class="math inline">\cos\alpha\cos\beta</span> 即得</p>
<h4 class="tc-h"><span>④</span>相位特例</h4>
<p class="eq"><span class="math display">\begin{aligned}
\sin\left(x+\tfrac{\pi}{3}\right)&amp;=\sin x\cos\tfrac{\pi}{3}+\cos x\sin\tfrac{\pi}{3}\\
&amp;=\tfrac{1}{2}\sin x+\tfrac{\sqrt{3}}{2}\cos x\\
\sin\left(x+\tfrac{\pi}{2}\right)&amp;=\sin x\cos\tfrac{\pi}{2}+\cos x\sin\tfrac{\pi}{2}\\
&amp;=0+\cos x=\cos x
\end{aligned}</span></p>
</figure>`;