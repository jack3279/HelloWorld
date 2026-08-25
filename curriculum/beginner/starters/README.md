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

全部造型打进 `.sb3` 时都是 SVG：

- 苹果、草地：直接用 `assets/` 里的色条 SVG
- 史蒂夫 / 大石：模型帧先放到 `costumes/*.png`，`generate:l01` 收成 Scratch 能画的色条 SVG（体素网格原文件浏览器能画，Scratch 会糊）

绿旗后站立帧会自己循环。跑步 / 走路造型先挂在角色上，第 5 课再让学生填「下一个造型」。

地面方块按贴图**内部 400px**放大（忽略四周 56px 留白），相邻重叠 4px，底下再铺一层泥土色，避免 Scratch 画出细缝。

打开方式：Scratch 3 桌面版、[scratch.mit.edu](https://scratch.mit.edu/projects/editor) 或 [TurboWarp](https://turbowarp.org/editor) → 文件 → 从电脑中加载。
