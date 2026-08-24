# 启蒙半成品（Scratch 3）

用本仓库 `assets/` 里的像素 SVG 打包成 `.sb3`。课堂发给学生 **起点**，老师自己留着 **参考答案**。

重新生成第一课：

```bash
npm run generate:l01
```

| 文件 | 给谁 | 里面有什么 |
| --- | --- | --- |
| `L01-我和我的大石.sb3` | 学生 | 草地背景、史蒂夫、苹果、大石。史蒂夫绿旗下已经「显示 + 移到左边」，**「将 x 坐标增加 10」是断开的**，接上再点绿旗。 |
| `L01-参考答案.sb3` | 老师 | 同一关，橙色积木已接上，数字是 200，一次绿旗碰到苹果。 |

角色造型是从 `assets/` 光栅化的 PNG（Scratch 自带 SVG 引擎画不了我们的体素网格）。背景草地仍用 `assets/blocks/grass-side.svg` 和 `dirt.svg` 拼进舞台。

打开方式：Scratch 3 桌面版、[scratch.mit.edu](https://scratch.mit.edu/projects/editor) 或 [TurboWarp](https://turbowarp.org/editor) → 文件 → 从电脑中加载。
