import { describe, expect, it } from "vitest";
import { oldDomainRedirect } from "./old-domain";

const ask = (host: string, path: string) =>
	oldDomainRedirect(
		new Request(`http://127.0.0.1:8893${path}`, { headers: { host } }),
	);

describe("heic.lab86.io", () => {
	it("sends its home page to the HEIC converter", () => {
		expect(ask("heic.lab86.io", "/")).toBe(
			"https://convert.lab86.io/heic-to-jpg",
		);
		expect(ask("HEIC.lab86.io:443", "/?ref=a")).toBe(
			"https://convert.lab86.io/heic-to-jpg?ref=a",
		);
	});

	it("keeps any other path", () => {
		expect(ask("heic.lab86.io", "/sitemap.xml")).toBe(
			"https://convert.lab86.io/sitemap.xml",
		);
		expect(ask("heic.lab86.io", "//evil.example/x")).toMatch(
			/^https:\/\/convert\.lab86\.io\//,
		);
	});

	it("leaves every other host alone", () => {
		for (const host of ["convert.lab86.io", "127.0.0.1:8893", "localhost"])
			expect(ask(host, "/")).toBeNull();
	});
});
