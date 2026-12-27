import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formats } from "./formats";
import { allPages, homePage, pageUrl, toolPages } from "./pages";
import { llmsTxt, pageHead, sitemapXml, structuredData } from "./seo";

describe("search and sharing", () => {
	it("gives every page its own title, description and heading", () => {
		for (const key of ["title", "description", "heading", "slug"] as const)
			expect(new Set(allPages.map((page) => page[key])).size).toBe(
				allPages.length,
			);
		for (const page of allPages) {
			expect(page.title.length).toBeLessThanOrEqual(66);
			expect(page.description.length).toBeLessThanOrEqual(158);
		}
	});

	it("points each canonical at its own URL", () => {
		for (const page of allPages)
			expect(pageHead(page).links).toEqual([
				{ rel: "canonical", href: pageUrl(page) },
			]);
		expect(pageUrl(homePage)).toBe("https://convert.lab86.io/");
	});

	it("lists every page once in the sitemap, and robots.txt points to it", () => {
		const locations = [...sitemapXml().matchAll(/<loc>(.*?)<\/loc>/g)].map(
			(match) => match[1],
		);
		expect(locations).toEqual(allPages.map(pageUrl));
		expect(readFileSync("public/robots.txt", "utf8")).toContain(
			"Sitemap: https://convert.lab86.io/sitemap.xml",
		);
	});

	it("makes no rating claims in structured data", () => {
		for (const page of allPages) {
			const json = JSON.stringify(structuredData(page));
			expect(json).not.toMatch(/aggregateRating|"review"|FAQPage/);
			expect(json.includes("BreadcrumbList")).toBe(page.slug !== "");
		}
	});

	it("has a share picture for every page", () => {
		for (const page of allPages)
			expect(existsSync(`public/og/${page.slug || "home"}.png`)).toBe(true);
	});

	it("covers every page in llms.txt under a single H1", () => {
		const body = llmsTxt();
		expect(body.match(/^# /gm)).toHaveLength(1);
		for (const page of toolPages) expect(body).toContain(pageUrl(page));
	});

	it("keeps the format count on the home page right", () => {
		const others = Number(/and (\d+) other/.exec(homePage.description)?.[1]);
		expect(others + 5).toBe(formats.filter((f) => f.canInput).length);
	});
});
