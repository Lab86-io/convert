import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const url = process.env.TEST_URL ?? "http://127.0.0.1:8894";
const executablePath = process.env.CHROMIUM_PATH;
const heicPath = process.env.HEIC_FIXTURE;
const mediaPath = process.env.MEDIA_FIXTURE;
const zoomPath = process.env.ZOOM_FIXTURE;
assert(executablePath, "CHROMIUM_PATH is required");

const fixtures = {
	csv: {
		name: "records.csv",
		mimeType: "text/csv",
		buffer: Buffer.from("name,count\npears,3\napples,5\n"),
	},
	...(heicPath
		? {
				heic: {
					name: "photo.heic",
					mimeType: "image/heic",
					buffer: await readFile(heicPath),
				},
			}
		: {}),
	...(mediaPath
		? {
				media: {
					name: "clip.mp4",
					mimeType: "video/mp4",
					buffer: await readFile(mediaPath),
				},
			}
		: {}),
	...(zoomPath
		? {
				zoom: {
					name: "double_click_to_convert_01.zoom",
					mimeType: "application/octet-stream",
					buffer: await readFile(zoomPath),
				},
			}
		: {}),
};

const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const runtimeErrors = [];
page.on("pageerror", (error) => runtimeErrors.push(error.message));
page.on("console", (message) => {
	if (message.type() === "error") runtimeErrors.push(message.text());
});

// The format guide is a list too, so only count rows in the workspace.
const fileRows = page.getByRole("region", { name: "Your files" }).getByRole("listitem");

async function reset() {
	await page.goto(url, { waitUntil: "domcontentloaded" });
	await page.getByRole("heading", { name: /file converter/i }).waitFor();
	await page.waitForTimeout(1_000);
}

async function convertOne(file, target) {
	await reset();
	await page.locator('input[type="file"]').setInputFiles(file);
	if (target) await page.getByLabel(new RegExp(`output format for ${file.name}`, "i")).selectOption(target);
	await page
		.getByRole("button", { name: /convert all|recover recording/i })
		.click({ timeout: 30_000 });
	const download = page.getByRole("link", { name: /download/i });
	const retry = page.getByRole("button", { name: /retry/i });
	const outcome = await Promise.race([
		download.waitFor({ timeout: 180_000 }).then(() => "done"),
		retry.waitFor({ timeout: 180_000 }).then(() => "error"),
	]);
	if (outcome === "error") throw new Error(`Conversion failed: ${await fileRows.innerText()}`);
	return download.evaluate(async (link) => {
		const response = await fetch(link.href);
		const blob = await response.blob();
		return {
			name: link.download,
			size: blob.size,
			type: blob.type,
			text: blob.type.includes("json") ? await blob.text() : "",
		};
	});
}

try {
	await reset();
	await page.screenshot({ path: "/tmp/lab86-convert-home.png", fullPage: true });
	const queueFixtures = Object.values(fixtures);
	await page.locator('input[type="file"]').setInputFiles(queueFixtures);
	await fileRows.nth(queueFixtures.length - 1).waitFor();
	assert.equal(await fileRows.count(), queueFixtures.length);
	await page.screenshot({ path: "/tmp/lab86-convert-queue.png", fullPage: true });

	const csv = await convertOne(fixtures.csv);
	assert(csv.name.endsWith(".json") && JSON.parse(csv.text)[0].count === 3);
	console.log(`CSV smoke passed: ${csv.size} bytes`);

	// Opening another converter must not lose the batch.
	await page.getByRole("link", { name: "HEIC to JPG" }).first().click();
	await page.waitForURL("**/heic-to-jpg");
	assert.equal(await page.getByRole("link", { name: /download/i }).count(), 1);

	const sitemap = await (await fetch(`${url}/sitemap.xml`)).text();
	const paths = [...sitemap.matchAll(/<loc>https:\/\/convert\.lab86\.io(.*?)<\/loc>/g)].map((match) => match[1]);
	assert(paths.length > 1, "sitemap.xml lists no pages");
	await Promise.all(
		paths.map(async (path) => {
			const response = await fetch(url + path);
			const html = await response.text();
			assert.equal(response.status, 200, path);
			assert.deepEqual(
				[...html.matchAll(/<link rel="canonical" href="(.*?)"/g)].map((match) => match[1]),
				[`https://convert.lab86.io${path}`],
			);
			assert.equal([...html.matchAll(/<h1/g)].length, 1, `${path} needs one h1`);
		}),
	);
	for (const path of ["/no-such-page", "/no/such/page"]) {
		const missing = await fetch(url + path);
		const head = (await missing.text()).split("</head>")[0];
		assert.equal(missing.status, 404, path);
		assert.equal([...head.matchAll(/content="noindex"/g)].length, 1, `${path} needs one noindex`);
		assert(!head.includes('rel="canonical"'), `${path} must not claim a canonical`);
	}
	console.log(`Search smoke passed: ${paths.length} pages`);

	let heic = null;
	if ("heic" in fixtures) {
		heic = await convertOne(fixtures.heic);
		assert(heic.name.endsWith(".jpg") && heic.size > 1_000);
		console.log(`HEIC smoke passed: ${heic.size} bytes`);
	}

	let media = null;
	if ("media" in fixtures) {
		media = await convertOne(fixtures.media, "mp3");
		assert(media.name.endsWith(".mp3") && media.size > 1_000);
		console.log(`Media smoke passed: ${media.size} bytes`);
	}

	let zoom = null;
	if (fixtures.zoom) {
		zoom = await convertOne(fixtures.zoom);
		assert(zoom.name.endsWith(".mp4") && zoom.size > 10_000);
		console.log(`Zoom recovery smoke passed: ${zoom.size} bytes`);
	}

	await page.screenshot({ path: "/tmp/lab86-convert-results.png", fullPage: true });
	await page.setViewportSize({ width: 390, height: 844 });
	await page.screenshot({ path: "/tmp/lab86-convert-mobile.png", fullPage: true });
	const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
	assert(overflow <= 1, `Mobile layout overflows by ${overflow}px`);
	assert.deepEqual(runtimeErrors, []);
	console.log(
		JSON.stringify(
			{
				outputs: [
					csv,
					...(heic ? [heic] : []),
					...(media ? [media] : []),
					...(zoom ? [zoom] : []),
				],
				overflow,
			},
			null,
			2,
		),
	);
} finally {
	await browser.close();
}
