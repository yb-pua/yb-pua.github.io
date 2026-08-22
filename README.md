# yb-pua.github.io

袁博的公开个人主页，使用 Markdown 维护内容并通过 GitHub Pages 自动发布。

## 内容结构

- `content/index.md`：首页介绍
- `content/capabilities.md`：专业能力
- `content/research.md`：研究方向
- `content/about.md`：个人介绍
- `content/resume.md`：公开脱敏履历
- `content/cases/*.md`：脱敏实践详情
- `content/cases.json`：案例卡片标题、分类与摘要

## 公开边界

本站仅允许发布经过确认的公开内容：

- 所有外部单位统一写为“某单位”
- 不发布电话号码、QQ、微信或备用邮箱
- 不发布项目源码、PoC、报告、截图、数据集或日志
- 不发布域名、IP、接口、载荷、密钥或内部网络信息
- 不展示退役、部队或军事身份信息

`npm run check` 会构建网站，并检查旧联系方式、真实单位名称、手机号和失效的站内链接。

## 本地使用

```bash
npm install
npm run dev
```

更新 Markdown 后运行：

```bash
npm run release
```

该命令会完成构建与隐私检查，并把生成页面同步到仓库根目录。提交到 `main` 后，GitHub Pages 会直接发布静态文件；GitHub Actions 同时执行独立校验。

## 联系

[ybsec@stu.xupt.edu.cn](mailto:ybsec@stu.xupt.edu.cn)
