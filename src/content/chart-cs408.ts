/**
 * 408 速成图示页（`#chart`）。
 *
 * 为什么单独一页：速成概述按科分页（QK01–QK04），读者需要一张「先看全局」的
 * 导航图 —— 分值怎么分、综合题怎么串、每个计算落在哪。这里只放图与表，
 * 不重复正文的推导；正文仍在各科速成页与详细分章。
 */
export const CHART_408_TITLE = '408 速成 · 得分图示';
export const CHART_408_VERSION = 'v1.0';

export const CHART_408_MD = `
# 408 速成 · 得分图示

> 用法：先看分值地图，再看四科主干，最后对着「综合题必写清单」检查自己能不能写出中间步骤。
> 这一页只给结构，具体公式在四科速成页的「得分计算全表」。

## 1. 分值地图

| 科目 | 总分 | 单选 | 综合 | 综合题号 |
|---|---|---|---|---|
| 数据结构 | 45 | 20 | 25 | 41（10）+ 42（15） |
| 组成原理 | 45 | 24 | 21 | 43（8）+ 44（13） |
| 操作系统 | 35 | 20 | 15 | 45（7）+ 46（8） |
| 计算机网络 | 25 | 16 | 9 | 47（9） |

一句话：**单选的 80 分决定及格，综合的 70 分决定名次**；42 题的 15 分是全卷单题最高。

## 2. 四科主干

:::figure 图 1：数据结构主线与手算落点
<svg viewBox="0 0 720 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="数据结构主线与手算落点">
<defs><marker id="arwds" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="currentColor" fill-opacity=".75"/></marker></defs>
<rect x="26.0" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="131.3" y="27" text-anchor="middle" font-size="13" fill="currentColor">线性表</text>
<text x="131.3" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">地址 / 平均移动</text>
<rect x="254.7" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="360.0" y="27" text-anchor="middle" font-size="13" fill="currentColor">栈/队列</text>
<text x="360.0" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">出栈 / 循环队列</text>
<rect x="483.3" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="588.7" y="27" text-anchor="middle" font-size="13" fill="currentColor">树</text>
<text x="588.7" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">遍历 / 哈夫曼</text>
<rect x="26.0" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="131.3" y="119" text-anchor="middle" font-size="13" fill="currentColor">图</text>
<text x="131.3" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">Prim / 最短路 / 关键路径</text>
<rect x="254.7" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="360.0" y="119" text-anchor="middle" font-size="13" fill="currentColor">查找</text>
<text x="360.0" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">ASL / 折半 / B 树</text>
<rect x="483.3" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="588.7" y="119" text-anchor="middle" font-size="13" fill="currentColor">排序</text>
<text x="588.7" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">比较 / 趟数 / 外部</text>
<line x1="236.7" y1="31.0" x2="250.7" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwds)"/>
<line x1="465.3" y1="31.0" x2="479.3" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwds)"/>
<path d="M588.7,54.0 L588.7,68.0 L131.3,68.0 L131.3,96.0" fill="none" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwds)"/>
<line x1="236.7" y1="123.0" x2="250.7" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwds)"/>
<line x1="465.3" y1="123.0" x2="479.3" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwds)"/>
</svg>
:::

:::figure 图 2：组成原理主线与手算落点
<svg viewBox="0 0 720 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="组成原理主线与手算落点">
<defs><marker id="arwco" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="currentColor" fill-opacity=".75"/></marker></defs>
<rect x="26.0" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="131.3" y="27" text-anchor="middle" font-size="13" fill="currentColor">表示</text>
<text x="131.3" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">补码 / 浮点</text>
<rect x="254.7" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="360.0" y="27" text-anchor="middle" font-size="13" fill="currentColor">运算</text>
<text x="360.0" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">乘除 / ALU</text>
<rect x="483.3" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="588.7" y="27" text-anchor="middle" font-size="13" fill="currentColor">存储层次</text>
<text x="588.7" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">Cache / 页表 / TLB</text>
<rect x="26.0" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="131.3" y="119" text-anchor="middle" font-size="13" fill="currentColor">指令</text>
<text x="131.3" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">寻址 / 格式</text>
<rect x="254.7" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="360.0" y="119" text-anchor="middle" font-size="13" fill="currentColor">CPU</text>
<text x="360.0" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">微操作 / 流水线</text>
<rect x="483.3" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="588.7" y="119" text-anchor="middle" font-size="13" fill="currentColor">总线 / I/O</text>
<text x="588.7" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">定时 / 带宽 / DMA</text>
<line x1="236.7" y1="31.0" x2="250.7" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwco)"/>
<line x1="465.3" y1="31.0" x2="479.3" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwco)"/>
<path d="M588.7,54.0 L588.7,68.0 L131.3,68.0 L131.3,96.0" fill="none" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwco)"/>
<line x1="236.7" y1="123.0" x2="250.7" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwco)"/>
<line x1="465.3" y1="123.0" x2="479.3" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwco)"/>
</svg>
:::

:::figure 图 3：操作系统主线与手算落点
<svg viewBox="0 0 720 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="操作系统主线与手算落点">
<defs><marker id="arwos" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="currentColor" fill-opacity=".75"/></marker></defs>
<rect x="26.0" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="131.3" y="27" text-anchor="middle" font-size="13" fill="currentColor">进程 / 线程</text>
<text x="131.3" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">五态 / PCB</text>
<rect x="254.7" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="360.0" y="27" text-anchor="middle" font-size="13" fill="currentColor">调度</text>
<text x="360.0" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">周转 / HRRN</text>
<rect x="483.3" y="8" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="588.7" y="27" text-anchor="middle" font-size="13" fill="currentColor">同步 / 死锁</text>
<text x="588.7" y="44" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">PV / 银行家</text>
<rect x="26.0" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="131.3" y="119" text-anchor="middle" font-size="13" fill="currentColor">内存</text>
<text x="131.3" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">页表 / EAT / 置换</text>
<rect x="254.7" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="360.0" y="119" text-anchor="middle" font-size="13" fill="currentColor">文件</text>
<text x="360.0" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">inode / 混合索引</text>
<rect x="483.3" y="100" width="210.7" height="46" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="588.7" y="119" text-anchor="middle" font-size="13" fill="currentColor">I/O</text>
<text x="588.7" y="136" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".62">缓冲 / SPOOLing</text>
<line x1="236.7" y1="31.0" x2="250.7" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwos)"/>
<line x1="465.3" y1="31.0" x2="479.3" y2="31.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwos)"/>
<path d="M588.7,54.0 L588.7,68.0 L131.3,68.0 L131.3,96.0" fill="none" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwos)"/>
<line x1="236.7" y1="123.0" x2="250.7" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwos)"/>
<line x1="465.3" y1="123.0" x2="479.3" y2="123.0" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwos)"/>
</svg>
:::

:::figure 图 4：计算机网络分层与每层算法
<svg viewBox="0 0 720 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="计算机网络分层与每层算法">
<defs><marker id="arwnet" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="currentColor" fill-opacity=".75"/></marker></defs>
<rect x="48" y="16" width="190" height="42" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="143.0" y="42" text-anchor="middle" font-size="13" fill="currentColor">应用层</text>
<text x="266" y="42" font-size="11" fill="currentColor" fill-opacity=".65">HTTP / DNS / FTP / SMTP</text>
<line x1="143.0" y1="60" x2="143.0" y2="69" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwnet)"/>
<rect x="48" y="72" width="190" height="42" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="143.0" y="98" text-anchor="middle" font-size="13" fill="currentColor">传输层</text>
<text x="266" y="98" font-size="11" fill="currentColor" fill-opacity=".65">端口 / 窗口 / 拥塞 / 序号</text>
<line x1="143.0" y1="116" x2="143.0" y2="125" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwnet)"/>
<rect x="48" y="128" width="190" height="42" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="143.0" y="154" text-anchor="middle" font-size="13" fill="currentColor">网络层</text>
<text x="266" y="154" font-size="11" fill="currentColor" fill-opacity=".65">子网 / CIDR / 分片 / 路由</text>
<line x1="143.0" y1="172" x2="143.0" y2="181" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwnet)"/>
<rect x="48" y="184" width="190" height="42" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="143.0" y="210" text-anchor="middle" font-size="13" fill="currentColor">链路层</text>
<text x="266" y="210" font-size="11" fill="currentColor" fill-opacity=".65">CRC / 窗口 / 最小帧</text>
<line x1="143.0" y1="228" x2="143.0" y2="237" stroke="currentColor" stroke-opacity=".55" marker-end="url(#arwnet)"/>
<rect x="48" y="240" width="190" height="42" rx="3" fill="none" stroke="currentColor" stroke-opacity=".55"/>
<text x="143.0" y="266" text-anchor="middle" font-size="13" fill="currentColor">物理层</text>
<text x="266" y="266" font-size="11" fill="currentColor" fill-opacity=".65">奈氏 / 香农 / 时延</text>
</svg>
:::

## 3. 得分计算流向

\`\`\`text
读题
 ├ 认科目：是代价、位数、时间，还是表？
 ├ 认题型：套哪一行「得分计算全表」
 ├ 先写公式，再代数（单位跟着写）
 ├ 查端点：0 起还是 1 起、块内偏移几位、折返算不算
 └ 写结论：中间表/甘特图/时空图就是步骤分

四类落点
 数据结构 → 表（遍历序、ASL 分母、关键路径四表）
 组成原理 → 拆位（芯片、Cache、指令、页表）
 操作系统 → 画图（甘特、置换、地址翻译、磁盘）
 计算机网络 → 分段（时延、分片、窗口、拥塞）
\`\`\`

## 4. 综合题必写清单

| 题 | 动笔前先写 | 不写就扣的分 |
|---|---|---|
| 41 | 中间表：遍历序列、ASL 分母、关键路径四张表 | 只写答案没有步骤分 |
| 42 | 函数原型、边界（空表/头结点）、复杂度、指针顺序 | 边界漏一个就降档 |
| 43 | 片内地址位数、片选位数、各片地址范围；Cache 三段划分 | 地址范围整段错 |
| 44 | 微操作每拍的源与目的、时空图、冒险处理 | 少画一拍全错 |
| 45 | 甘特图、$Need$ 表、信号量初值与 P/V 顺序 | 初值写反整题崩 |
| 46 | 每次访存次数、块号落在哪一级 | 漏算一级索引或 TLB |
| 47 | 前缀与可用地址数、分片偏移与 MF、拥塞逐轮 | 偏移单位写成字节 |

## 5. 三个最容易漏的公式

$$T_a=hT_c+(1-h)(T_c+T_m),\\qquad EAT=t_T+(2-h)t_m$$

$$L_{\\min}=2\\tau R,\\qquad U=\\frac{W T_f}{T_f+RTT}$$

三句话：平均访问时间先看清串行还是并行；争用期是往返 $2\\tau$；信道利用率先比窗口与 RTT，超过就封顶 1。

## 6. 七条题线怎么用

| 题线 | 速成页给什么 | 拔高页补什么 |
|---|---|---|
| 41 树图手算 | 遍历、ASL、关键路径的表格骨架 | 多组变式与端点陷阱 |
| 42 算法设计 | 原型+边界+复杂度模板 | 链表/树/图完整代码 |
| 43 存储与地址 | 拆位公式与地址范围 | 芯片扩展、TLB+Cache 联合 |
| 44 数据通路与流水线 | 取指四段骨架 | 微操作表、时空图、冒险 |
| 45 调度与死锁 | 甘特图与银行家步骤 | 多级反馈、资源分配图 |
| 46 同步与地址翻译 | PV 初值与访存次数 | 三类经典 PV、多级页表 |
| 47 子网与 TCP | 子网/分片/窗口/拥塞公式 | 聚合、逐段分片、逐轮拥塞 |

> 速成页负责「认得出 + 写得出公式」，拔高页负责「完整走到数」。两页不重复正文。
`;
