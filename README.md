# 桌面风扇 3D 查看器

[打开在线查看器](https://yangjunjun.github.io/desk-fan-viewer/)

使用 Vue 3、TypeScript 和 Three.js 展示 Blender 制作的风扇模型。拖动旋转、滚轮缩放、右键平移。可以切换预设视角和背景，调节机头俯仰，或下载 GLB 模型。

## 本地开发

使用 Node.js 26 和 pnpm 12。

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

## 发布

GitHub Pages 从 main 分支的 docs 目录发布。修改源码或替换 src/Fan.glb 后，执行 `pnpm run build:pages`，将源码及 docs 的更新一同提交并推送至 main。

运行 `pnpm run build` 后执行 `node offline.mjs` 可在项目上级目录生成单文件离线版 FanViewer.html。
