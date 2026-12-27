// Draws public/og/*.png, the pictures shown when a page is shared. Run it after
// changing a heading or feed in src/lib/pages.ts:
//   CHROMIUM_PATH=/path/to/chrome pnpm og
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright-core";
import { allPages } from "../src/lib/pages.ts";

const executablePath = process.env.CHROMIUM_PATH;
assert(executablePath, "CHROMIUM_PATH is required");

const font = (await readFile("public/fonts/cooper-700.woff2")).toString("base64");
const icon = (await readFile("public/icon.svg"))
	.toString()
	.replace(/<rect[^>]*>/, "");
const colors = {
	image: "#ffb3cf",
	audio: "#ffd447",
	video: "#9ccbff",
	data: "#8fdfbf",
	text: "#d8c7ff",
};

const html = (page) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Cooper;src:url(data:font/woff2;base64,${font});font-weight:700}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;background:#ff7d5e;color:#2b0b10;font:700 32px/1.1 Cooper;position:relative}
.brand{position:absolute;left:56px;top:44px;display:flex;align-items:center;gap:10px;font-size:38px}
.brand svg{width:70px;height:70px}
h1{position:absolute;left:64px;top:160px;width:590px;height:410px;display:flex;align-items:center;font-size:${page.heading.length > 44 ? 66 : 76}px;line-height:1.06;text-wrap:balance}
.m{position:absolute;left:710px;top:78px;width:430px}
.row{display:flex;justify-content:center;gap:14px}
.s{width:124px;height:170px;padding:40px 12px 0;font-size:27px;clip-path:polygon(0 0,calc(100% - 30px) 0,100% 30px,100% 100%,0 100%);position:relative}
.s::after{content:"";position:absolute;top:0;right:0;width:30px;height:30px;background:rgb(43 11 16/.28);clip-path:polygon(0 0,100% 100%,0 100%)}
.s:nth-child(1){transform:rotate(-4deg) translateY(16px)}.s:nth-child(3){transform:rotate(5deg) translateY(22px)}
.b{position:relative;margin-top:-22px;height:190px;border-radius:30px;background:#4a1620;box-shadow:inset 0 9px 0 #6b2431,inset 0 -12px 0 #2b0b10;padding:40px 22px 34px}
.b::before{content:"";position:absolute;left:7%;right:7%;top:17px;height:9px;border-radius:9px;background:#1a0508}
.p{height:100%;border-radius:14px;background:#fffdf8;display:grid;place-items:center;font-size:34px}
.o{width:112px;height:130px;background:#fffdf8;display:flex;align-items:flex-end;justify-content:center;padding-bottom:14px;font-size:30px;margin-top:-10px;position:relative;z-index:-1}
</style><div class="brand">${icon}Lab86 Convert</div><h1>${page.heading}</h1>
<div class="m"><div class="row">${page.feed.in.map(([label, color]) => `<div class="s" style="background:${colors[color]}">${label}</div>`).join("")}</div>
<div class="b"><div class="p">No upload</div></div>
<div class="row">${page.feed.out.map((label) => `<div class="o">${label}</div>`).join("")}</div></div>`;

await mkdir("public/og", { recursive: true });
const browser = await chromium.launch({ executablePath, headless: true });
await Promise.all(
	allPages.map(async (page) => {
		const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
		await tab.setContent(html(page));
		await tab.evaluate(() => document.fonts.ready);
		await tab.screenshot({ path: `public/og/${page.slug || "home"}.png` });
	}),
);
await browser.close();
