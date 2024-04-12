import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";
const [out, ...files] = process.argv.slice(2);
const html = path.join(path.dirname(out), "_sheet.html");
fs.writeFileSync(
  html,
  `<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#333">${files
    .map(
      (f) =>
        `<figure style="margin:0;color:#fff;font:14px sans-serif"><figcaption>${path.basename(
          f
        )}</figcaption><img style="width:100%" src="${path.basename(f)}"></figure>`
    )
    .join("")}</body>`
);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1800, height: 800 } });
await p.goto("file://" + html);
await p.waitForTimeout(500);
await p.screenshot({ path: out, fullPage: true });
await b.close();
