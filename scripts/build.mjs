import { readFile, rm, mkdir, writeFile, cp, stat } from "node:fs/promises";
import path from "node:path";
import { marked } from "marked";

const root = process.cwd();
const dist = path.join(root, "dist");
const contentRoot = path.join(root, "content");
const site = JSON.parse(await readFile(path.join(contentRoot, "site.json"), "utf8"));
const cases = JSON.parse(await readFile(path.join(contentRoot, "cases.json"), "utf8"));
const baseUrl = "https://yb-pua.github.io";
const currentYear = new Date().getFullYear();

marked.use({ gfm: true, breaks: false });

const nav = [
  ["/", "首页"],
  ["/cases/", "实践"],
  ["/capabilities/", "能力"],
  ["/research/", "研究"],
  ["/about/", "关于"],
];

const pages = [
  { slug: "capabilities", title: "专业能力", kicker: "CAPABILITIES", description: "以闭环结果组织安全能力，而不是罗列工具名称。" },
  { slug: "research", title: "研究方向", kicker: "RESEARCH", description: "国密零信任、身份认证与 AI 安全的研究与工程实践。" },
  { slug: "about", title: "关于我", kicker: "ABOUT", description: "我对安全工作、证据、边界与交付的理解。" },
  { slug: "resume", title: "公开履历", kicker: "PUBLIC PROFILE", description: "用于公开访问的脱敏履历版本。" },
];

const escapeHtml = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");

const hasOgImage = await stat(path.join(root, "public", "og.jpg")).then(() => true).catch(() => false);

function navMarkup(active = "/") {
  return nav.map(([href, label]) => `<a href="${href}"${href === active ? ' aria-current="page"' : ""}>${label}</a>`).join("");
}

function shell({ title, description, body, active = "/", route = "/", pageType = "website" }) {
  const canonical = `${baseUrl}${route === "/" ? "" : route}`;
  const og = hasOgImage ? `
  <meta property="og:image" content="${baseUrl}/og.jpg">
  <meta property="og:image:alt" content="袁博的网络安全个人主页">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${baseUrl}/og.jpg">` : "";
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="author" content="${escapeHtml(site.name)}">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="theme-color" content="#0b1014">
  <meta property="og:type" content="${pageType}">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:site_name" content="${escapeHtml(site.name)} · ${escapeHtml(site.role)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonical}">${og}
  <link rel="canonical" href="${canonical}">
  <title>${escapeHtml(title)}</title>
  <script>document.documentElement.dataset.theme=localStorage.getItem("yb-theme")||"dark";</script>
  <link rel="stylesheet" href="/assets/styles.css">
  <script src="/assets/app.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#content">跳至主要内容</a>
  <header class="site-header">
    <nav class="nav-shell" aria-label="主导航">
      <a class="brand" href="/" aria-label="${escapeHtml(site.name)}个人主页">
        <span class="brand-mark" aria-hidden="true">YB</span>
        <span class="brand-copy"><strong>${escapeHtml(site.englishName)}</strong><span>${escapeHtml(site.role)}</span></span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-navigation">菜单</button>
      <div class="nav-links" id="primary-navigation">${navMarkup(active)}<a class="nav-contact" href="mailto:${site.email}">联系</a><button class="theme-toggle" type="button" data-theme-toggle aria-label="切换明暗主题">◐</button></div>
    </nav>
  </header>
  <main id="content">${body}</main>
  <footer class="site-footer">
    <div class="footer-shell">
      <div><strong>${escapeHtml(site.name)}</strong><span>${escapeHtml(site.role)}</span></div>
      <div class="footer-links"><a href="/resume/">公开履历</a><a href="${site.github}" target="_blank" rel="noopener noreferrer">GitHub</a><a href="mailto:${site.email}">${site.email}</a></div>
      <span>© ${currentYear} · 合法授权 · 内容脱敏</span>
    </div>
  </footer>
</body>
</html>`;
}

function caseCard(item, compact = false) {
  const tags = item.tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join("");
  return `<article class="case-card${compact ? " compact" : ""}" data-case-card data-category="${escapeHtml(item.category)}" data-reveal>
    <div class="case-card-top"><span class="case-category">${escapeHtml(item.category)}</span><span class="case-signal">${escapeHtml(item.signal)}</span></div>
    <h3><a href="/cases/${item.slug}/">${escapeHtml(item.title)}</a></h3>
    <p>${escapeHtml(item.summary)}</p>
    <div class="tag-row">${tags}</div>
    <a class="text-link" href="/cases/${item.slug}/" aria-label="查看${escapeHtml(item.title)}">查看脱敏案例 <span aria-hidden="true">↗</span></a>
  </article>`;
}

function sectionHeading(kicker, title, copy = "") {
  return `<div class="section-heading" data-reveal><p class="section-kicker">${escapeHtml(kicker)}</p><h2>${escapeHtml(title)}</h2>${copy ? `<p>${escapeHtml(copy)}</p>` : ""}</div>`;
}

function pageHeader({ kicker, title, description }) {
  return `<header class="page-hero"><div class="page-hero-inner" data-reveal><p class="section-kicker">${escapeHtml(kicker)}</p><h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p></div></header>`;
}

async function markdown(filename) {
  return marked.parse(await readFile(path.join(contentRoot, filename), "utf8"));
}

async function writeRoute(route, html) {
  const folder = route === "/" ? dist : path.join(dist, route.replace(/^\//, ""));
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, "index.html"), html, "utf8");
}

const homeMarkdown = await markdown("index.md");
const featuredCases = cases.filter(item => item.featured).map(item => caseCard(item, true)).join("");
const capabilityCards = [
  ["01", "安全运营", "从海量告警中提取可信信号，关联资产、账号、流量与主机证据。"],
  ["02", "应急响应", "完成发现、研判、隔离、恢复、整改与复盘，重视生产连续性。"],
  ["03", "授权评估", "覆盖 Web、API、移动应用与 AI 业务，输出可落地的风险分级。"],
  ["04", "安全自动化", "使用脚本和 AI 处理重复工作，同时保留人工复核与责任边界。"],
].map(([number, title, copy]) => `<article class="capability-card" data-reveal><span>${number}</span><h3>${title}</h3><p>${copy}</p></article>`).join("");

const proofItems = [
  ["3000+", "服务器批量排查"],
  ["千万级", "告警分析实践"],
  ["多平台", "Web / APP / API / AI"],
  ["全链路", "发现至复盘闭环"],
].map(([value, label]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join("");

const homeBody = `
<section class="hero">
  <div class="hero-copy" data-reveal>
    <p class="availability"><span aria-hidden="true"></span>${escapeHtml(site.availability)} · ${escapeHtml(site.targetRoles)}</p>
    <p class="eyebrow">Security · Response · Identity</p>
    <h1>把复杂安全事件<span>转化为可执行闭环</span></h1>
    <p class="hero-lead">正在寻找安全运营、应急响应及 AI 安全方向的机会。${escapeHtml(site.status)}，${escapeHtml(site.description)}</p>
    <div class="hero-actions"><a class="button primary" href="/cases/">查看脱敏实践</a><a class="button" href="/resume/">阅读公开履历</a><a class="button" href="${site.github}" target="_blank" rel="noopener noreferrer">GitHub 主页 ↗</a></div>
  </div>
  <aside class="identity-card" aria-label="个人身份卡片" data-reveal>
    <div class="monogram" aria-hidden="true">YB</div>
    <div class="identity-meta"><strong>${escapeHtml(site.name)} · ${escapeHtml(site.role)}</strong><span>${escapeHtml(site.location)} / ${escapeHtml(site.email)}</span></div>
  </aside>
</section>
<section class="proof-strip" aria-label="代表性成果"><div class="proof-grid">${proofItems}</div></section>
<section class="section-shell intro-grid">
  <div>${sectionHeading("APPROACH", "从证据到行动", "安全判断必须能被复核，安全行动必须能够闭环。")}</div>
  <div class="prose" data-reveal>${homeMarkdown}</div>
</section>
<section class="section-shell">
  ${sectionHeading("SELECTED WORK", "代表性脱敏实践", "保留职责、方法和结果，不展示单位、资产与利用细节。")}
  <div class="case-grid featured-grid">${featuredCases}</div>
  <div class="section-action"><a class="button" href="/cases/">查看全部实践</a></div>
</section>
<section class="section-shell">
  ${sectionHeading("CAPABILITY SYSTEM", "可重复的能力系统")}
  <div class="capability-grid">${capabilityCards}</div>
</section>
<section class="section-shell workflow-section">
  ${sectionHeading("WORKFLOW", "安全事件闭环")}
  <ol class="workflow" data-reveal><li><span>01</span>发现</li><li><span>02</span>研判</li><li><span>03</span>处置</li><li><span>04</span>整改</li><li><span>05</span>复盘</li></ol>
</section>
<section class="section-shell contact-panel" data-reveal>
  <div><p class="section-kicker">CONTACT</p><h2>讨论安全问题、研究方向或岗位机会</h2></div>
  <div><a class="button primary" href="mailto:${site.email}">发送邮件</a><p>${site.email}</p></div>
</section>`;

await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, "assets"), { recursive: true });
await cp(path.join(root, "src/styles.css"), path.join(dist, "assets/styles.css"));
await cp(path.join(root, "src/app.js"), path.join(dist, "assets/app.js"));

if (await stat(path.join(root, "public")).then(() => true).catch(() => false)) {
  await cp(path.join(root, "public"), dist, { recursive: true });
}

await writeRoute("/", shell({
  title: `${site.name}｜${site.role}`,
  description: `${site.name}正在求职：${site.targetRoles}。${site.description}`,
  body: homeBody,
  route: "/",
}));

const categories = [...new Set(cases.map(item => item.category))];
const filters = ["全部", ...categories].map((category, index) => `<button type="button" data-case-filter="${escapeHtml(category)}" aria-pressed="${index === 0 ? "true" : "false"}">${escapeHtml(category)}</button>`).join("");
const casesBody = `${pageHeader({ kicker: "AUTHORIZED PRACTICE", title: "脱敏实践", description: "只展示经授权场景中的职责、方法和可公开结果。" })}
<section class="section-shell case-index"><div class="filter-row" aria-label="案例筛选">${filters}</div><div class="case-grid">${cases.map(item => caseCard(item)).join("")}</div><p class="privacy-note">所有单位名称、资产、接口、漏洞参数、样本和原始交付材料均未公开。</p></section>`;
await writeRoute("/cases/", shell({ title: `脱敏实践｜${site.name}`, description: "安全运营、应急响应与授权安全评估的脱敏案例。", body: casesBody, active: "/cases/", route: "/cases/" }));

for (const item of cases) {
  const caseContent = await markdown(`cases/${item.slug}.md`);
  const tags = item.tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join("");
  const body = `<article class="case-detail">
    <header class="case-detail-hero"><div class="case-detail-meta"><a href="/cases/">← 返回实践</a><span>${escapeHtml(item.category)}</span></div><h1>${escapeHtml(item.title)}</h1><p>${escapeHtml(item.summary)}</p><div class="case-facts"><div><span>角色</span><strong>${escapeHtml(item.role)}</strong></div><div><span>代表结果</span><strong>${escapeHtml(item.signal)}</strong></div></div><div class="tag-row">${tags}</div></header>
    <div class="case-layout"><div class="case-rail"><span>公开说明</span><p>内容经过脱敏处理，不包含可识别单位、资产或利用细节。</p></div><div class="prose case-prose">${caseContent}</div></div>
  </article>`;
  await writeRoute(`/cases/${item.slug}/`, shell({ title: `${item.title}｜${site.name}`, description: item.summary, body, active: "/cases/", route: `/cases/${item.slug}/`, pageType: "article" }));
}

for (const page of pages) {
  const pageContent = await markdown(`${page.slug}.md`);
  const body = `${pageHeader(page)}<section class="section-shell page-content"><div class="prose wide" data-reveal>${pageContent}</div></section>`;
  await writeRoute(`/${page.slug}/`, shell({ title: `${page.title}｜${site.name}`, description: page.description, body, active: `/${page.slug}/`, route: `/${page.slug}/` }));
}

const notFoundBody = `<section class="not-found"><p class="section-kicker">404</p><h1>页面不存在</h1><p>这个地址可能已经调整，返回首页继续浏览。</p><a class="button primary" href="/">返回首页</a></section>`;
await writeFile(path.join(dist, "404.html"), shell({ title: `页面不存在｜${site.name}`, description: "页面不存在。", body: notFoundBody, route: "/404.html" }), "utf8");

const routes = ["/", "/cases/", ...cases.map(item => `/cases/${item.slug}/`), ...pages.map(page => `/${page.slug}/`)];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map(route => `  <url><loc>${baseUrl}${route === "/" ? "/" : route}</loc></url>`).join("\n")}\n</urlset>\n`;
await writeFile(path.join(dist, "sitemap.xml"), sitemap, "utf8");
await writeFile(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`, "utf8");

console.log(`Built ${routes.length} routes to dist/`);
