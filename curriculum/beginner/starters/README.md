# 启蒙半成品（Scratch 3）

用本仓库 `assets/` 里的像素 **矢量 SVG** 打包成 `.sb3`。课堂发给学生 **起点**，老师自己留着 **参考答案**。

```bash
npm run generate:starters   # L01 + L02 + L03
npm run generate:l01
npm run generate:l02
npm run generate:l03
```

| 文件 | 给谁 | 里面有什么 |
| --- | --- | --- |
| `L01-我和我的大石.sb3` | 学生 | 「将 x 坐标增加 10」断开，接到绿旗「移到」下面。 |
| `L01-参考答案.sb3` | 老师 | 一次 +200 碰到苹果。 |
| `L02-我和我的大石.sb3` | 学生 | 「重复 10 次」里已有「等待 0.08」；橙色「增加 10」断开，拖到等待上面。 |
| `L02-参考答案.sb3` | 老师 | 重复 20 次：每次 +10 再等待（一共 200，看得见一步步走）。 |
| `L03-我和我的大石.sb3` | 学生 | 绿旗只回到左边；「当按下右移键」外壳是空的，旁边断开「增加 4」。 |
| `L03-参考答案.sb3` | 老师 | 右键已接上增加 4；走到大石身边会说话。 |

**全部造型都是 SVG 矢量**（没有 PNG）：

- 苹果、草地：`assets/` 里的色条 SVG
- 史蒂夫 / 大石：`assets/steve-sprites/`、`assets/iron-golem-sprites/` 的模型帧，打包前去掉描边和嵌套组，变成 Scratch 能画的扁平路径（放大全屏仍然清晰）

绿旗后站立帧会自己循环。跑步 / 走路造型先挂在角色上，第 5 课再让学生填「下一个造型」。

地面方块按贴图**内部 400px**放大（忽略四周 56px 留白），相邻重叠 4px，底下再铺一层泥土色，避免 Scratch 画出细缝。

打开方式：Scratch 3 桌面版、[scratch.mit.edu](https://scratch.mit.edu/projects/editor) 或 [TurboWarp](https://turbowarp.org/editor) → 文件 → 从电脑中加载。
