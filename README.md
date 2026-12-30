# 黄龙 · 五彩池与黄龙古寺 ｜ Huanglong

**[在线游览 · Live tour ↗](https://ironadd.github.io/huanglong-3d/)**　·　[模型下载 · Blender + GLB](https://github.com/ironadd/huanglong-3d/releases/latest/download/huanglong-3d-models.zip)　·　[山河入境 · Explore China in 3D](https://ironadd.github.io/)

沿 7.1 公里虚拟栈道穿过金沙铺地，绕五彩池看黄龙古寺。<br>
[Circle the Five-Color Ponds](https://ironadd.github.io/huanglong-3d/#pools/walk/2/0) to see how the terraces step down the valley below Huanglong Temple. The longer boardwalk loop follows both banks.

[![从五彩池上方看梯形池群和黄龙古寺，实际场景的 Blender 渲染](docs/preview.jpg)](https://ironadd.github.io/huanglong-3d/)

[沿栈道走全程](https://ironadd.github.io/huanglong-3d/#gate/walk/8/0)

从西岸进沟，沿着迎宾池和三道瀑口往上走。过了金沙铺地，滩面开始分成小池，水里的灌木在盆景池一段最密。步道经过黄龙中寺和黄龙古寺，在五彩池两侧绕成一圈，再从东侧林间回到沟口。

## 怎么看

网页有 24 个固定机位和 8 条游线。拖动可以转身，滚轮缩放，选择「徒步」可按站点跳转、自动前行、查看路线图和高程。浏览器地址会保留站点和进度。下列数字是三维模型中的路径长度。

| 线路 | 里程 | 停靠点 |
| --- | ---: | ---: |
| [沟口至五彩池](https://ironadd.github.io/huanglong-3d/#gate/walk/1/0) | 3.46 km | 23 |
| [五彩池环线](https://ironadd.github.io/huanglong-3d/#pools/walk/2/0) | 984 m | 10 |
| 迎宾池与飞瀑 | 772 m | 7 |
| 金沙铺地至明镜倒映池 | 806 m | 5 |
| 林间彩池群 | 1.13 km | 6 |
| 中寺至古寺 | 276 m | 4 |
| 东林下行线 | 3.14 km | 10 |
| 黄龙沟全程环游 | 7.11 km | 37 |

## 场景结构

- 地形以北纬 32.72681°、东经 103.83271° 为局部原点，覆盖约 36.86 公里见方。每单位为一米，向东为 +X，向南为 +Z，Y 从海拔 3500 米起算。谷底剖面、台基和木道做了局部整形。
- `src/pools.js` 以疏密不一的采样点分割池面，两侧池缘应用相同的坐标扰动。十组共生成2,169 个池体，每池独立定水位，青绿深水和浅金边缘使用顶点色。近看可见薄堤、裸枝和水中灌丛。
- `src/sinter.js` 生成金沙铺地的曲面与横埂、瀑口岩坎、细股流水。网页水面会随时间变化，通用 GLB 保留静态形态和色彩。模型包另有已打包材质的 Blender 5.3 工程和预设相机。
- `src/route.js` 定义物理栈道和线路。`npm test` 检查路线顺序、相机转场、树冠避让、顶点数据，并在路径中心及两侧用射线抽样检查木板落脚和净空。

## 本地运行与导出

使用 Node.js 22。构建和导出共用同一套地形与近景生成器，网页按需生成几何体，无需先下载模型包。

```sh
npm ci
npm run dev
npm run build
npm run export
blender -b --factory-startup -P tools/blender_scene.py -- --glb exports/huanglong-3d.glb --width 1920 --samples 36
```

## 参考与许可

本作由 AI 辅助创作。近景依据地貌和照片作艺术化重建。单池边界、数量、寺院构造、线路与高程均有简化，仅供游览与创作，不适合实地导航或测绘。

- [松潘县人民政府的五彩池介绍](https://songpan.gov.cn/spxrmzf/c100050/202604/4cf867b1b14e4d8ab973da4ef445af75.shtml)与[湖南省林业局的黄龙地貌介绍](https://lyj.hunan.gov.cn/lyj/tslm_71206/lykp/syjs/201512/t20151227_2618033.html)用于核对池群、水色和景点名称。
- [五彩池望古寺](https://commons.wikimedia.org/wiki/File:Five-colored-Pond_and_Huanglong-temple_Huanglong_Sichuan_China.jpg)、[钙华边缘](https://commons.wikimedia.org/wiki/File:Huanglong_travertine_pools_with_temple.jpg)、[池畔栈道](https://commons.wikimedia.org/wiki/File:Huanglonggou_Pools.jpg)与[林间池水](https://commons.wikimedia.org/wiki/File:Huanglong_Mountain,_Sichuan_-_4069826249.jpg)仅作目视参考，照片未打包或用作贴图。
- 地标定位参考 [Mapcarta](https://mapcarta.com/N1845186107) 的 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 信息。
- 原创代码与造型按 [MIT](LICENSE) 发布。地形与包含地形的导出模型须保留 [Copernicus 数据许可和声明](public/DATA.txt)。[Three.js 声明](public/THREE-LICENSE.txt) 另附。

## 下一站 · Where to next?

<table>
<tr>
<td align="center" width="33%"><a href="https://ironadd.github.io/jiuzhaigou-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/jiuzhaigou.webp" alt="九寨沟 · Jiuzhaigou"><br><strong>九寨沟</strong><br><sub>Jiuzhaigou</sub></a><br><a href="https://github.com/ironadd/jiuzhaigou-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/daocheng-yading-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/daocheng-yading.webp" alt="稻城亚丁 · Daocheng Yading"><br><strong>稻城亚丁</strong><br><sub>Daocheng Yading</sub></a><br><a href="https://github.com/ironadd/daocheng-yading-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/yulongxueshan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/yulongxueshan.webp" alt="玉龙雪山 · Jade Dragon Snow Mountain"><br><strong>玉龙雪山</strong><br><sub>Jade Dragon Snow Mountain</sub></a><br><a href="https://github.com/ironadd/yulongxueshan-3d">源码 · Code</a></td>
</tr>
</table>

**[山河入境 · 数字中国 3D 山河](https://ironadd.github.io/)**　·　[查找游线 · Find a route](https://ironadd.github.io/#routes)　·　[系列索引 · All 35 projects](https://github.com/ironadd/ironadd.github.io)

---

**[访问统计说明 · Privacy](https://ironadd.github.io/privacy.html)**　官方演示页只按日期和项目汇总浏览次数，不设置统计 Cookie。自行部署的副本不会上报。

The official demo counts page views by day and project. No analytics cookies. Self-hosted copies do not report.
