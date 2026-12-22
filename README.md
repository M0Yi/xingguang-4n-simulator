# 星光 4N · 迷你激光雕刻机 3D 演示

[观看八步拼装视频](https://m0yi.github.io/xingguang-4n-simulator/assembly.html) · [下载拼装 MP4](https://m0yi.github.io/xingguang-4n-simulator/assembly.mp4) · [直接运行](https://m0yi.github.io/xingguang-4n-simulator/#run) · [分步拼装](https://m0yi.github.io/xingguang-4n-simulator/) · [排线与引线](https://m0yi.github.io/xingguang-4n-simulator/#cables) · [观看整机运行视频](https://m0yi.github.io/xingguang-4n-simulator/demo.mp4)

一个用 Three.js 编写的非官方交互演示。在浏览器中观察双轴传动、激光头走线和风扇叶轮，并在虚拟木片上模拟雕刻。程序不连接硬件。

![公开版运行画面](docs/preview.png)

## 拼装视频

[分章节播放](https://m0yi.github.io/xingguang-4n-simulator/assembly.html) · 2 分 01 秒 · 1080p · 30 帧/秒。视频按八步展示 28 个装配动作。橙点指示当前零件，虚线箭头标出移动方向。网页支持点击步骤跳转，MP4 也内嵌章节标记。

| 起点 | 步骤 | 起点 | 步骤 |
| --- | --- | --- | --- |
| 00:03 | 激光头滑块 | 00:56 | 侧框、风扇与排线 |
| 00:11 | X 轴传动 | 01:29 | 格栅与饰条 |
| 00:24 | 转接板与导向件 | 01:37 | 前后窗框 |
| 00:40 | 底框与主板接线 | 01:49 | 顶盖与检查 |

## 体验

- 拖动以旋转，滚轮或双指缩放。点击零件或标签查看细节。分步拼装提供 8 个步骤，爆炸图可调整分解距离。
- 运行模式可选山水、星环、繁花。红光沿路径移动，空移时熄光。切换整机、雕刻和风扇视角时进度保持不变。
- 空格切换播放与暂停，左右方向键切换步骤或视角，R 复位相机。支持拖动进度、变速和重播。
- 选择 PCB 或电机视图中的排线，可单独观察连接位置。点击激光头引线后继续播放，查看线束弯曲。

## 本地开发

使用支持 WebGL 2 的浏览器。仓库内的 `docs/index.html` 已内嵌网页代码与 Three.js，直接打开就能使用 3D 演示。离线观看视频时请保留整个 `docs` 目录。

修改源码后用 Node.js 22 和 npm 重新构建。

```sh
npm ci
npm test
npm run build
```

GitHub Pages 发布 main 分支下的 docs 目录。构建会更新独立网页，预览图和演示视频单独保存。

| 文件 | 职责 |
| --- | --- |
| `parts.js`、`machine.js`、`pcb.js` | 用几何图元绘制示意外壳、风扇、主板和转接板 |
| `motor.js`、`cables.js`、`leads.js` | 丝杆运动、软排线回弯和双芯引线 |
| `paths.js`、`engraving.js`、`run-panel.js` | 规划模拟路径，绘制刻痕与同步轨迹 |
| `stage.js`、`shading.js` | 场景、光照、相机和各视图可见性 |
| `template.html`、`viewer.js` | 中文界面、输入与时间轴 |
| `check_run.mjs` | 校验轨迹连续性、行程、返程、刻痕与风扇动画 |

## 来源与许可

硬件参考流浪的星星的[星光 4N 项目](https://makerworld.com.cn/zh/models/1834602-xing-guang-4nmi-ni-ji-guang-diao-ke-ji)与[原作者组装教程](https://b23.tv/mW4b2cy)。

本仓库以 [MIT 许可证](LICENSE)提供原创演示代码。网页中的 Three.js 保留其原始许可证。公开版采用程序化示意几何，随附视频也使用这套示意模型。原作打印网格、PCB 工程和教程视频均未收录，原作权利由原作者保留。请勿把动画尺寸、线序、行程或速度作为加工和接线依据。
