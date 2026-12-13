/**
 * 数一速成图示页（`#chart`）。
 *
 * 与 408 的同名页同构：只放分值、主线、评分路线与公式地图；
 * 正文与算例在三科速成页（QK05–QK07）与详细分章。
 */
export const CHART_MATH1_TITLE = '数一速成 · 得分图示';
export const CHART_MATH1_VERSION = 'v1.0';

export const CHART_MATH1_MD = `
# 数一速成 · 得分图示

> 用法：先用分值地图定位主战场，再用三科主线回忆「这一步为什么存在」，
> 最后对着评分路线检查：方法名、条件、中间量有没有写。

## 1. 分值地图

| 科目 | 分值 | 占比 | 主要载体 |
|---|---|---|---|
| 高等数学 | 84 | 56% | 选择、填空、解答 |
| 线性代数 | 33 | 22% | 选择、填空、解答 |
| 概率统计 | 33 | 22% | 选择、填空、解答 |

全卷 150 分：选择 $10\\times5$、填空 $6\\times5$、解答 $6\\times70$。

一句话：**高数决定能不能上 100，线代与概率决定 100 以上稳不稳**。

## 2. 三科主线

:::figure 图 1：高等数学主线与公式落点
<svg viewBox="0 0 720 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="高等数学主线与公式落点">
<defs><marker id="arwhs" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="currentColor" fill-opacity=".75"/></marker></defs>
<rect x="26.0" y="8" width="153.5" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="102.8" y="27" text-anchor="middle" font-size="13" fill="currentColor">极限</text>
<text x="102.8" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">等价 / 泰勒 / 洛必达</text>
<rect x="197.5" y="8" width="153.5" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="274.2" y="27" text-anchor="middle" font-size="13" fill="currentColor">一元微分</text>
<text x="274.2" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">中值 / 曲率</text>
<rect x="369.0" y="8" width="153.5" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="445.8" y="27" text-anchor="middle" font-size="13" fill="currentColor">一元积分</text>
<text x="445.8" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">换元 / 分部 / 旋转体</text>
<rect x="540.5" y="8" width="153.5" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="617.2" y="27" text-anchor="middle" font-size="13" fill="currentColor">多元微分</text>
<text x="617.2" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">偏导 / 可微 / 极值</text>
<rect x="26.0" y="100" width="153.5" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="102.8" y="119" text-anchor="middle" font-size="13" fill="currentColor">重积分</text>
<text x="102.8" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">极坐标 / 雅可比</text>
<rect x="197.5" y="100" width="153.5" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="274.2" y="119" text-anchor="middle" font-size="13" fill="currentColor">场论</text>
<text x="274.2" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">格林 / 高斯 / 斯托克斯</text>
<rect x="369.0" y="100" width="153.5" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="445.8" y="119" text-anchor="middle" font-size="13" fill="currentColor">级数</text>
<text x="445.8" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">判敛 / 幂级数 / 傅里叶</text>
<rect x="540.5" y="100" width="153.5" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="617.2" y="119" text-anchor="middle" font-size="13" fill="currentColor">常微分方程</text>
<text x="617.2" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">一阶 / 常系数 / 欧拉</text>
<line x1="179.5" y1="31.0" x2="193.5" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwhs)"/>
<line x1="351.0" y1="31.0" x2="365.0" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwhs)"/>
<line x1="522.5" y1="31.0" x2="536.5" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwhs)"/>
<path d="M617.2,54.0 L617.2,68.0 L102.8,68.0 L102.8,96.0" fill="none" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwhs)"/>
<line x1="179.5" y1="123.0" x2="193.5" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwhs)"/>
<line x1="351.0" y1="123.0" x2="365.0" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwhs)"/>
<line x1="522.5" y1="123.0" x2="536.5" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwhs)"/>
</svg>
:::

:::figure 图 2：线性代数三条主线
<svg viewBox="0 0 720 302" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="线性代数三条主线">
<defs><marker id="arwla" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="currentColor" fill-opacity=".75"/></marker></defs>
<text x="18" y="41" font-size="11.5" fill="currentColor" fill-opacity=".65">秩线</text>
<rect x="96.0" y="14" width="138.0" height="44" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="165.0" y="32" text-anchor="middle" font-size="12.5" fill="currentColor">行列式</text>
<text x="165.0" y="48" text-anchor="middle" font-size="9.8" fill="currentColor" fill-opacity=".62">展开 / 化三角</text>
<line x1="234.0" y1="36.0" x2="246.0" y2="36.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwla)"/>
<rect x="250.0" y="14" width="138.0" height="44" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="319.0" y="32" text-anchor="middle" font-size="12.5" fill="currentColor">矩阵</text>
<text x="319.0" y="48" text-anchor="middle" font-size="9.8" fill="currentColor" fill-opacity=".62">逆 / 伴随</text>
<line x1="388.0" y1="36.0" x2="400.0" y2="36.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwla)"/>
<rect x="404.0" y="14" width="138.0" height="44" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="473.0" y="32" text-anchor="middle" font-size="12.5" fill="currentColor">秩</text>
<text x="473.0" y="48" text-anchor="middle" font-size="9.8" fill="currentColor" fill-opacity=".62">不等式 / 极大无关组</text>
<line x1="542.0" y1="36.0" x2="554.0" y2="36.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwla)"/>
<rect x="558.0" y="14" width="138.0" height="44" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="627.0" y="32" text-anchor="middle" font-size="12.5" fill="currentColor">方程组</text>
<text x="627.0" y="48" text-anchor="middle" font-size="9.8" fill="currentColor" fill-opacity=".62">解的判定</text>
<text x="18" y="137" font-size="11.5" fill="currentColor" fill-opacity=".65">特征线</text>
<rect x="96.0" y="110" width="178.0" height="44" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="185.0" y="128" text-anchor="middle" font-size="12.5" fill="currentColor">特征值</text>
<text x="185.0" y="144" text-anchor="middle" font-size="9.8" fill="currentColor" fill-opacity=".62">|λE−A|=0</text>
<line x1="274.0" y1="132.0" x2="286.0" y2="132.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwla)"/>
<rect x="290.0" y="110" width="178.0" height="44" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="379.0" y="128" text-anchor="middle" font-size="12.5" fill="currentColor">相似对角化</text>
<text x="379.0" y="144" text-anchor="middle" font-size="9.8" fill="currentColor" fill-opacity=".62">几何重数</text>
<line x1="468.0" y1="132.0" x2="480.0" y2="132.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwla)"/>
<rect x="484.0" y="110" width="178.0" height="44" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="573.0" y="128" text-anchor="middle" font-size="12.5" fill="currentColor">实对称</text>
<text x="573.0" y="144" text-anchor="middle" font-size="9.8" fill="currentColor" fill-opacity=".62">正交 / 谱分解</text>
<text x="18" y="233" font-size="11.5" fill="currentColor" fill-opacity=".65">二次型</text>
<rect x="96.0" y="206" width="178.0" height="44" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="185.0" y="224" text-anchor="middle" font-size="12.5" fill="currentColor">标准形</text>
<text x="185.0" y="240" text-anchor="middle" font-size="9.8" fill="currentColor" fill-opacity=".62">配方法</text>
<line x1="274.0" y1="228.0" x2="286.0" y2="228.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwla)"/>
<rect x="290.0" y="206" width="178.0" height="44" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="379.0" y="224" text-anchor="middle" font-size="12.5" fill="currentColor">惯性</text>
<text x="379.0" y="240" text-anchor="middle" font-size="9.8" fill="currentColor" fill-opacity=".62">p / q / r</text>
<line x1="468.0" y1="228.0" x2="480.0" y2="228.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwla)"/>
<rect x="484.0" y="206" width="178.0" height="44" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="573.0" y="224" text-anchor="middle" font-size="12.5" fill="currentColor">正定</text>
<text x="573.0" y="240" text-anchor="middle" font-size="9.8" fill="currentColor" fill-opacity=".62">五判据</text>
</svg>
:::

:::figure 图 3：概率统计主线与公式落点
<svg viewBox="0 0 720 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="概率统计主线与公式落点">
<defs><marker id="arwps" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="currentColor" fill-opacity=".75"/></marker></defs>
<rect x="26.0" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="131.3" y="27" text-anchor="middle" font-size="13" fill="currentColor">事件</text>
<text x="131.3" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">全概率 / 贝叶斯</text>
<rect x="254.7" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="360.0" y="27" text-anchor="middle" font-size="13" fill="currentColor">一维分布</text>
<text x="360.0" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">密度 / 分布函数</text>
<rect x="483.3" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="588.7" y="27" text-anchor="middle" font-size="13" fill="currentColor">多维分布</text>
<text x="588.7" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">卷积 / max / min</text>
<rect x="26.0" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="131.3" y="119" text-anchor="middle" font-size="13" fill="currentColor">数字特征</text>
<text x="131.3" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">期望 / 方差 / 协方差</text>
<rect x="254.7" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="360.0" y="119" text-anchor="middle" font-size="13" fill="currentColor">抽样分布</text>
<text x="360.0" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">χ² / t / F</text>
<rect x="483.3" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="588.7" y="119" text-anchor="middle" font-size="13" fill="currentColor">估计 / 检验</text>
<text x="588.7" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">MLE / 区间 / 拒绝域</text>
<line x1="236.7" y1="31.0" x2="250.7" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwps)"/>
<line x1="465.3" y1="31.0" x2="479.3" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwps)"/>
<path d="M588.7,54.0 L588.7,68.0 L131.3,68.0 L131.3,96.0" fill="none" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwps)"/>
<line x1="236.7" y1="123.0" x2="250.7" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwps)"/>
<line x1="465.3" y1="123.0" x2="479.3" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwps)"/>
</svg>
:::

## 3. 解答题评分路线

\`\`\`text
读题
 ├ 归位：求概率 / 求分布 / 求数字特征 / 做推断
 ├ 写方法名：洛必达、格林、正交变换、极大似然……
 ├ 写条件：0/0、正向闭曲线、方差已知与否、独立同分布
 ├ 写中间量：辅助函数、特征多项式、似然函数、枢轴量
 └ 写结论：区间/检验要写方向，几何题要写坐标轴

扣分高发
 只写结果不写方法名
 条件缺失（洛必达不验型、格林不看方向）
 分位点方向反（χ²/F 不对称）
 概率题不写分布函数直接代密度
\`\`\`

## 4. 公式地图

$$\\text{极限：}\\lim\\frac{0}{0}\\Rightarrow\\text{等价替换/泰勒/洛必达},\\qquad \\kappa=\\frac{|y''|}{(1+y'^2)^{3/2}}$$

$$\\text{积分：}\\int_a^b f=F(b)-F(a),\\qquad V=\\pi\\int y^2\\,dx,\\qquad S=2\\pi\\int y\\,ds$$

$$\\text{场论：}\\oint_L Pdx+Qdy=\\iint_D\\left(\\frac{\\partial Q}{\\partial x}-\\frac{\\partial P}{\\partial y}\\right)d\\sigma,\\qquad \\iint_{\\Sigma} \\operatorname{div}F\\,dV=\\oiint_{\\partial\\Sigma}F\\cdot n\\,dS$$

$$\\text{线代：}\\det(\\lambda E-A)=0,\\qquad Q^TAQ=\\Lambda,\\qquad p+q=r$$

$$\\text{概率：}f_Z(z)=\\int f_X(x)f_Y(z-x)\\,dx,\\qquad \\frac{(n-1)S^2}{\\sigma^2}\\sim\\chi^2(n-1)$$

## 5. 数一独有考点（性价比最高的补分点）

| 考点 | 一句话 |
|---|---|
| 曲率与曲率圆 | $\\kappa=|y''|/(1+y'^2)^{3/2}$，圆心在法线上 |
| 旋转体侧面积 | $S=2\\pi\\int y\\,ds$，不是 $2\\pi\\int y\\,dx$ |
| 空间曲线切线与法平面 | 切向量取导数，法平面用点法式 |
| 曲面切平面与法线 | 法向量取梯度 |
| 散度与旋度 | $\\nabla\\cdot F$、$\\nabla\\times F$，先算再套公式 |
| 傅里叶级数 | 先判奇偶省一半系数 |
| 欧拉方程 | 换元 $x=e^t$ 化常系数 |
| 隐函数存在定理 | $F_z\\ne0$ 才能解出 $z(x,y)$ |

## 6. 速成页与拔高页的分工

| 科目 | 速成页给什么 | 拔高页补什么 |
|---|---|---|
| 高数 | 三科速算表、方法名与条件、最小例子 | 辅助函数、幂级数求和、补面与换元（DM01–DM05、DM08） |
| 线代 | 行列式/秩/特征值/二次型全表 | 含参讨论、正定反用（DM06） |
| 概率 | 分布/期望/估计/检验全表 | 卷积、max/min、次序统计量（DM07） |

> 速成页负责「拿到题知道套哪一行」，拔高页负责「完整走到答案」。两页不重复正文。
`;
