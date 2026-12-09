# 于卓凡（Zhuofan Yu）个人学术与机器人工程主页

面向 2027 保研（推免）与学术交流构建的静态个人网站，基于 Astro 5 构建，融合 **Physical-AI 深空黑曜石主视觉** 与 **工程图纸浅色一键切换**。

## 本地预览与构建

```powershell
# 1. 安装依赖（首次）
npm install

# 2. 启动本地开发预览（支持热更新）
npm run dev

# 3. 静态打包构建（输出至 dist/，可直接部署到 GitHub Pages）
npm run build
npm run preview
```

## 后续修改个人信息指南

- **个人简介、联系方式、GPA/排名、核心课程、竞赛奖项、能力矩阵、补充项目**：全部集中在 [`src/data/profile.js`](src/data/profile.js)，修改保存即可生效。
- **个人生活照**：替换 `public/media/profile-life.webp`（建议上半身正方形或 4:5 构图）。
- **一页简历 PDF**：替换 `public/media/zhuofan-yu-cv.pdf`。
- **在研论文专题页**：[`src/pages/research/tactile-recovery.astro`](src/pages/research/tactile-recovery.astro)（媒体位于 `public/media/research/`）。
- **核心机器人工程 Case Study**：[`src/projects/pepper-robot.md`](src/projects/pepper-robot.md) 与 [`src/projects/warehouse.md`](src/projects/warehouse.md)。

## 部署到 GitHub Pages

1. 在 GitHub（`zhuofanyu18-tech`）新建名为 `zhuofanyu18-tech.github.io` 的公开仓库。
2. 将本目录推送至该仓库，并在仓库 `Settings → Pages` 中选择 **GitHub Actions**（使用 Astro 官方静态部署工作流）或直接发布 `dist/` 目录。
3. 构建产物总计约 `26.4 MB`，访问地址即为 `https://zhuofanyu18-tech.github.io/`。
