import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const scanRoots = ["content", "dist"];
const forbidden = [
  ["退役军人", /退役军人/g],
  ["军事身份", /火箭军|人民武装部|部队|四有[^<\n]{0,8}士兵/g],
  ["旧联系方式", /jgym[^\s<)]*@|yuanbo980116|13324577612|qm\.qq\.com|微信|QQ联系方式/gi],
  ["真实单位", /商汤|中石油|昆仑数智|银保信|中铝|兰州石化|兴业银行|SHEIN|深信服|启明星辰|新华三|CloudFuture/g],
  ["疑似公网资产", /\b(?:kapii|sensecore|xiaohuanxiong|kunlunjyk|hiunihealth|hinews|hainanfp)\b/gi],
  ["疑似中国手机号", /(?<!\d)1[3-9]\d{9}(?!\d)/g],
];

async function filesUnder(target) {
  const result = [];
  for (const entry of await readdir(target, { withFileTypes: true })) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) result.push(...await filesUnder(full));
    else if (/\.(?:md|json|html|css|js|xml|txt)$/i.test(entry.name)) result.push(full);
  }
  return result;
}

const findings = [];
for (const folder of scanRoots) {
  const target = path.join(root, folder);
  if (!await stat(target).then(() => true).catch(() => false)) continue;
  for (const file of await filesUnder(target)) {
    const text = await readFile(file, "utf8");
    for (const [label, pattern] of forbidden) {
      pattern.lastIndex = 0;
      if (pattern.test(text)) findings.push(`${path.relative(root, file)}: ${label}`);
    }
  }
}

const internalLinks = [];
for (const file of await filesUnder(path.join(root, "dist"))) {
  if (!file.endsWith(".html")) continue;
  const html = await readFile(file, "utf8");
  for (const match of html.matchAll(/href="(\/[^"]*)"/g)) {
    const href = match[1].split("#")[0].split("?")[0];
    if (href.startsWith("/assets/") || href.endsWith(".xml") || href.endsWith(".txt")) continue;
    internalLinks.push(href);
  }
}

for (const href of new Set(internalLinks)) {
  const target = href === "/" ? path.join(root, "dist", "index.html") : href.endsWith("/") ? path.join(root, "dist", href, "index.html") : path.join(root, "dist", href);
  if (!await stat(target).then(() => true).catch(() => false)) findings.push(`broken internal link: ${href}`);
}

if (findings.length) {
  console.error(findings.join("\n"));
  process.exit(1);
}

console.log(`Public-content check passed; ${new Set(internalLinks).size} internal links verified.`);
