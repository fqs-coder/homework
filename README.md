# 下一站，概率｜互动概率课

一座公交站的六幕互动概率课：从「等公交」到「集卡」，亲手理解**优惠券收集、无记忆性与检查悖论**。

## 文件结构

```
probability-site/
├── index.html      # ✅ 单文件成品（双击可离线打开，含全部功能，可直接部署）
├── README.md       # 本说明
├── .gitignore
└── source/         # 完整 Next.js 16 源代码（用于二次开发 / 重新构建）
```

## 方式一：GitHub Pages 部署（最简单，推荐）

成品 `index.html` 是**单文件、离线可用、零外部依赖**，放在仓库根目录即可直接跑：

1. 新建 GitHub 仓库（例如 `probability`）
2. 把 `index.html`（以及可选的 `source/` 目录）push 到仓库
3. 仓库 → **Settings → Pages**：
   - Source 选 `Deploy from a branch`
   - Branch 选 `main`，目录选 `/ (root)`
4. 保存后，访问 `https://你的用户名.github.io/仓库名/` 即可

## 方式二：Vercel 部署完整 Next.js 项目

想在线开发、持续迭代，用 `source/` 作为完整项目：

1. 把 `source/` 里的**内容**（不是 source 文件夹本身）push 到仓库根目录
2. 在 [Vercel](https://vercel.com) 导入该仓库（自动识别 Next.js）
3. 点击 Deploy 即可

本地开发 / 重新构建：

```bash
cd source
pnpm install
pnpm dev                  # 开发服务器
pnpm run build:single     # 生成单文件 HTML 到 public/probability-single.html
```

> 注意：必须使用 pnpm（项目已配置 `only-allow pnpm` 强制约束）。

## 技术栈

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui

## 六幕结构

先玩 → 历史 → 课本 → 实验台 → 延伸实验 → 回味

- **先玩**：等车 / 抽卡 / 集章三个日常场景 + 直觉陷阱
- **历史**：棣莫弗、泊松、布朗、爱因斯坦、费勒、冯·谢林六段故事
- **课本**：六张六色知识卡（无记忆性、优惠券收集、检查悖论、指数竞争、尾概率积分、模型边界）
- **实验台**：六线调度台，单次/批量模拟（次数可调）+ 首达时间分布
- **延伸实验**：大数定律、中心极限定理、贝叶斯更新三个交互实验
- **回味**：分享卡、12 题测验、追问问答

## 诚实声明

历史卡为教学性概述，公式采用独立指数到达等理想假设；模拟结果每次不同，不构成现实公交预测。
