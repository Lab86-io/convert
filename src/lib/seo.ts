import { formats } from "./formats";
import {
	allPages,
	type Block,
	homePage,
	pageImage,
	pageUrl,
	SITE_NAME,
	SITE_URL,
	type SitePage,
	toolPages,
} from "./pages";

const lab86 = {
	"@type": "Organization",
	"@id": "https://lab86.io/#company",
	name: "Lab86",
	url: "https://lab86.io/",
	logo: "https://lab86.io/lab86/logo/icon-512.png",
	founder: {
		"@type": "Person",
		"@id": "https://lab86.io/#person",
		name: "Jakob Langtry",
	},
};

/**
 * Describes only what the page shows. There are no ratings, because there are no
 * reviews, and no FAQPage, because Google retired that result in May 2026.
 */
export function structuredData(page: SitePage) {
	const website = {
		"@type": "WebSite",
		"@id": `${SITE_URL}/#website`,
		name: SITE_NAME,
		url: `${SITE_URL}/`,
		inLanguage: "en",
		publisher: { "@id": lab86["@id"] },
	};
	const app = {
		"@type": "WebApplication",
		"@id": `${SITE_URL}/#app`,
		name: SITE_NAME,
		url: `${SITE_URL}/`,
		description: homePage.description,
		image: pageImage(homePage),
		applicationCategory: "UtilitiesApplication",
		operatingSystem: "Any",
		browserRequirements: "Requires JavaScript",
		isAccessibleForFree: true,
		offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
		featureList: toolPages.map((tool) => tool.description),
		publisher: { "@id": lab86["@id"] },
	};
	const webPage = {
		"@type": "WebPage",
		"@id": `${pageUrl(page)}#page`,
		url: pageUrl(page),
		name: page.heading,
		description: page.description,
		dateModified: page.updated,
		inLanguage: "en",
		primaryImageOfPage: pageImage(page),
		isPartOf: { "@id": website["@id"] },
		about: { "@id": app["@id"] },
	};
	const breadcrumbs = {
		"@type": "BreadcrumbList",
		itemListElement: [homePage, page].map((crumb, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name: crumb.name,
			item: pageUrl(crumb),
		})),
	};
	return {
		"@context": "https://schema.org",
		"@graph": [
			website,
			lab86,
			app,
			webPage,
			...(page.slug ? [breadcrumbs] : []),
		],
	};
}

export function pageHead(page: SitePage) {
	const url = pageUrl(page);
	return {
		meta: [
			{ title: page.title },
			{ name: "description", content: page.description },
			{ name: "robots", content: "index, follow, max-image-preview:large" },
			{ property: "og:site_name", content: SITE_NAME },
			{ property: "og:title", content: page.title },
			{ property: "og:description", content: page.description },
			{ property: "og:type", content: "website" },
			{ property: "og:url", content: url },
			{ property: "og:image", content: pageImage(page) },
			{ property: "og:image:width", content: "1200" },
			{ property: "og:image:height", content: "630" },
			{ property: "og:image:alt", content: page.heading },
			{ name: "twitter:card", content: "summary_large_image" },
			{ "script:ld+json": structuredData(page) },
		],
		links: [{ rel: "canonical", href: url }],
	};
}

/** The noindex tag comes from <NotFound>, which every unknown URL renders. */
export const notFoundHead = {
	meta: [{ title: `Page not found | ${SITE_NAME}` }],
};

/** Google ignores priority and changefreq, so they are left out. */
export function sitemapXml(): string {
	const urls = allPages
		.map(
			(page) =>
				`  <url>\n    <loc>${pageUrl(page)}</loc>\n    <lastmod>${page.updated}</lastmod>\n  </url>`,
		)
		.join("\n");
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function blockMarkdown(block: Block): string {
	switch (block.kind) {
		case "text":
			return block.text;
		case "steps":
			return block.items.map((item, i) => `${i + 1}. ${item}`).join("\n");
		case "facts":
			return block.rows.map(([k, v]) => `- ${k}: ${v}`).join("\n");
		case "example":
			return [block.from, block.to]
				.map((side) => `${side.label}:\n\n\`\`\`\n${side.code}\n\`\`\``)
				.join("\n\n");
	}
}

/** Follows llmstxt.org: one H1, a summary, details under H3, then link lists. */
export function llmsTxt(): string {
	const inputs = formats.filter((f) => f.canInput).map((f) => f.label);
	const outputs = formats.filter((f) => f.canOutput).map((f) => f.label);
	const details = allPages.flatMap((page) =>
		page.sections.map(
			(section) =>
				`### ${page.slug ? `${page.name}: ` : ""}${section.heading}\n\n${section.blocks.map(blockMarkdown).join("\n\n")}`,
		),
	);
	return `${[
		`# ${SITE_NAME}`,
		`> ${homePage.description}`,
		homePage.lead,
		`Reads: ${inputs.join(", ")}.`,
		`Writes: ${outputs.join(", ")}.`,
		"A person has to use the page in a browser. There is no API, because files are never sent to a server.",
		...details,
		"## Pages",
		allPages
			.map((page) => `- [${page.name}](${pageUrl(page)}): ${page.description}`)
			.join("\n"),
		"## Source",
		"- [Source code](https://github.com/Lab86-io/convert)\n- [Lab86](https://lab86.io/): the company that makes it",
	].join("\n\n")}\n`;
}
