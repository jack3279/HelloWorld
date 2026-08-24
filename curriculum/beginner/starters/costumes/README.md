# Scratch 角色造型帧

`.sb3` 里的角色造型是 **SVG**（和苹果、草地一样的横条色块）。体素网格 SVG 浏览器能画，Scratch 的 Paper.js 会糊成色块，所以打包时会把这些 PNG 帧收成色条 SVG。

PNG 来自 `assets/steve-sprites/`、`assets/iron-golem-sprites/` 的模型帧。

| 文件 | 动画 |
| --- | --- |
| `steve-idle-a.png` `steve-idle-b.png` | 站立呼吸 |
| `steve-run-0.png` … `steve-run-7.png` | 跑步 |
| `golem-idle-0.png` … `golem-idle-7.png` | 站立 |
| `golem-walk-0.png` … `golem-walk-7.png` | 走路 |
