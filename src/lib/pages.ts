/**
 * Every indexable page on the site. The routes, page copy, <head> tags,
 * structured data, sitemap.xml, llms.txt and navigation all read from here.
 *
 * Copy may use `backticks` for file names and code. Keep each claim true to the
 * engines in src/lib/engines, and change `updated` only when a page's content
 * changes: it becomes the sitemap's <lastmod>, which Google ignores if it lies.
 */

export type Block =
	| { kind: "text"; text: string }
	| { kind: "steps"; items: readonly string[] }
	| { kind: "facts"; rows: ReadonlyArray<readonly [string, string]> }
	| {
			kind: "example";
			from: { label: string; code: string };
			to: { label: string; code: string };
	  };

export interface Section {
	heading: string;
	blocks: readonly Block[];
}

export interface SitePage {
	/** Path without the leading slash. Empty for the home page. */
	slug: string;
	/** Short name for navigation and breadcrumbs. */
	name: string;
	title: string;
	description: string;
	heading: string;
	lead: string;
	/** Labels on the sheets going into and coming out of the machine. */
	feed: { in: readonly SheetLabel[]; out: readonly string[] };
	sections: readonly Section[];
	updated: string;
}

export type SheetColor = "image" | "audio" | "video" | "data" | "text";
export type SheetLabel = readonly [label: string, color: SheetColor];

export const SITE_URL = "https://convert.lab86.io";
export const SITE_NAME = "Lab86 Convert";

const text = (value: string): Block => ({ kind: "text", text: value });

export const homePage: SitePage = {
	slug: "",
	name: SITE_NAME,
	title: "Free file converter that never uploads your files | Lab86 Convert",
	description:
		"Convert HEIC, MOV, WAV, DOCX, CSV and 25 other formats in your browser. Nothing is uploaded. Free, with no account and no ads.",
	heading: "I made a file converter. It never sees your files.",
	lead: "Drop in photos, video, audio, documents or data, and pick what you want back. Your own browser does the work, so nothing is uploaded. Free, with no account.",
	feed: {
		in: [
			["HEIC", "image"],
			["MOV", "video"],
			["WAV", "audio"],
		],
		out: ["JPG", "MP4", "MP3"],
	},
	sections: [
		{
			heading: "How can it work without an upload?",
			blocks: [
				text(
					"The converters are programs that run inside your browser tab. My server sends you the page and the converter code, and the files you drop stay on your computer.",
				),
				text(
					"You can check. Open your browser’s developer tools, choose Network, and convert a file. You’ll see converter code coming in and no file going out.",
				),
			],
		},
		{
			heading: "What are the limits?",
			blocks: [
				{
					kind: "facts",
					rows: [
						[
							"Video and audio",
							"500 MB per file, and up to 10 minutes of processing for each one.",
						],
						["Zoom recordings", "2 GB per recording."],
						["Everything else", "No set limit. Your device’s memory decides."],
						[
							"Batches",
							"Mix any formats. Files convert one at a time, and you can download them together as a ZIP.",
						],
					],
				},
			],
		},
		{
			heading: "Does it work on a phone?",
			blocks: [
				text(
					"Yes, for photos, audio, documents and data. Use a computer for long videos, because phones give a browser tab much less memory.",
				),
			],
		},
	],
	updated: "2026-12-27",
};

export const toolPages: readonly SitePage[] = [
	{
		slug: "zoom-recording-converter",
		name: "Zoom recordings",
		title: "Convert double_click_to_convert_01.zoom to MP4 | Lab86 Convert",
		description:
			"Recover a Zoom recording that never converted. Drop in double_click_to_convert_01.zoom and get an MP4, M4A or WAV. Runs in your browser, without Zoom.",
		heading: "Zoom left you a .zoom file. Get your MP4.",
		lead: "When `double_click_to_convert_01.zoom` won’t convert, drop it here. You get the cameras and shared screen as an MP4, or only the audio. You don’t need Zoom, and your meeting is never uploaded.",
		feed: {
			in: [
				["01.zoom", "video"],
				["02.zoom", "text"],
			],
			out: ["MP4", "M4A", "WAV"],
		},
		sections: [
			{
				heading: "Try Zoom first",
				blocks: [
					text(
						"If you still have the computer that recorded the meeting, open Zoom there, go to Meetings, then Recorded, and select Convert. If that works, use Zoom’s version.",
					),
					text(
						"Come back here if Zoom gets stuck or fails, or if you no longer have that computer. Zoom only converts a recording on the computer that made it. This page works on any computer.",
					),
				],
			},
			{
				heading: "How to recover the recording",
				blocks: [
					{
						kind: "steps",
						items: [
							"Find the meeting’s folder. Zoom normally keeps recordings in a folder named `Zoom` inside your Documents.",
							"Drop in the larger file, usually `double_click_to_convert_01.zoom`. If you have the `_02.zoom` file, add it too. The two are paired for you.",
							"Wait for the check. You’ll see how many cameras and screens it found and how long the recording is.",
							"Choose MP4, M4A or WAV, select Recover recording, and download the result. Your original isn’t changed.",
						],
					},
				],
			},
			{
				heading: "What you get back",
				blocks: [
					{
						kind: "facts",
						rows: [
							[
								"MP4",
								"Every camera and shared screen side by side in one video, with the meeting audio. Up to 16 video streams.",
							],
							["M4A", "The audio on its own, in a small file."],
							[
								"WAV",
								"The audio on its own, uncompressed. Best for editing or transcription.",
							],
						],
					},
				],
			},
			{
				heading: "When it can’t help",
				blocks: [
					{
						kind: "facts",
						rows: [
							[
								"Only `_02.zoom` is left",
								"That file normally holds control data, with no picture or sound to recover. You need the larger file.",
							],
							[
								"Over 2 GB",
								"The browser can’t hold the recording in memory. Close other tabs even for smaller ones, because recovery needs several copies at once.",
							],
							[
								"The MP4 has no sound",
								"The video was readable but the audio was stored in a way this page doesn’t know yet. It tells you before you convert.",
							],
							[
								"It says the file can’t be read",
								"Zoom doesn’t publish this format, so newer or badly damaged recordings may not open. Keep the original.",
							],
							[
								"Cloud recordings",
								"Those are already MP4 files. Download them from your account on Zoom’s website.",
							],
						],
					},
				],
			},
		],
		updated: "2026-12-27",
	},
	{
		slug: "heic-to-jpg",
		name: "HEIC to JPG",
		title: "Convert HEIC to JPG without uploading photos | Lab86 Convert",
		description:
			"Turn iPhone HEIC photos into JPG, PNG, WebP or PDF. Convert a whole batch in your browser at full size. Nothing is uploaded, and location data is removed.",
		heading: "Turn iPhone photos into JPGs.",
		lead: "Drop in as many HEIC photos as you like and download JPG, PNG, WebP or PDF. They’re converted on your device, at full size, and never uploaded.",
		feed: {
			in: [
				["HEIC", "image"],
				["HEIF", "image"],
			],
			out: ["JPG", "PNG", "PDF"],
		},
		sections: [
			{
				heading: "What happens to your photo",
				blocks: [
					{
						kind: "facts",
						rows: [
							["Size", "The same width and height as the original."],
							[
								"Quality",
								"90 out of 100 unless you move the slider. Lower it for a smaller file.",
							],
							[
								"Location and camera details",
								"Not copied. The JPG doesn’t say where or when the photo was taken, so keep the original if you need that.",
							],
							["Live Photos", "You get the still picture."],
							[
								"Speed",
								"About 3 seconds for a 12-megapixel photo on my M3 Pro MacBook.",
							],
						],
					},
				],
			},
			{
				heading: "JPG, PNG, WebP or PDF?",
				blocks: [
					{
						kind: "facts",
						rows: [
							["JPG", "Opens everywhere. The right choice for most photos."],
							[
								"PNG",
								"Loses nothing in saving, but it’s far bigger. My 12-megapixel test picture was 2.2 MB as a JPG and 22 MB as a PNG.",
							],
							[
								"WebP",
								"Good for websites. Safari can’t save it, so use Chrome, Edge or Firefox.",
							],
							["PDF", "One page per photo, for forms that only accept PDFs."],
						],
					},
				],
			},
			{
				heading: "Stop your iPhone making HEIC files",
				blocks: [
					text(
						"On the iPhone, open Settings, then Camera, then Formats, and choose Most Compatible. New photos are saved as JPG. They take up more space, and photos you already have don’t change.",
					),
				],
			},
		],
		updated: "2026-12-27",
	},
	{
		slug: "image-converter",
		name: "Images",
		title: "Convert AVIF, WebP, PNG and BMP to JPG | Lab86 Convert",
		description:
			"Convert AVIF, WebP, PNG, JPG, GIF, BMP and HEIC images to JPG, PNG, WebP or PDF in your browser. No upload, no account, and no change in size.",
		heading: "Get that image in a format that opens.",
		lead: "Convert AVIF, WebP, PNG, JPG, GIF, BMP and HEIC to JPG, PNG, WebP or PDF. Drop in a whole folder’s worth at once. Nothing is uploaded.",
		feed: {
			in: [
				["AVIF", "image"],
				["WebP", "image"],
				["BMP", "image"],
			],
			out: ["JPG", "PNG", "PDF"],
		},
		sections: [
			{
				heading: "What changes and what doesn’t",
				blocks: [
					{
						kind: "facts",
						rows: [
							["Size", "The same width and height as the original."],
							[
								"See-through areas",
								"Kept in PNG and WebP. JPG can’t store them, so they turn white.",
							],
							["Animated GIFs", "Only the first frame is converted."],
							[
								"Hidden details",
								"Location, camera and editing details aren’t copied to the new file.",
							],
							["PDF", "One page per image, shaped to fit it."],
						],
					},
				],
			},
			{
				heading: "Which format should I pick?",
				blocks: [
					{
						kind: "facts",
						rows: [
							["JPG", "Photos, email and upload forms."],
							[
								"PNG",
								"Screenshots, logos and anything with see-through areas.",
							],
							[
								"WebP",
								"Pictures on a website, where smaller files load faster. Safari can’t save WebP, so use Chrome, Edge or Firefox.",
							],
						],
					},
					text(
						"Converting a JPG to PNG doesn’t bring back detail the JPG already lost. It only makes the file bigger.",
					),
				],
			},
		],
		updated: "2026-12-27",
	},
	{
		slug: "video-converter",
		name: "Video",
		title: "Convert MOV, MKV and AVI to MP4 in your browser | Lab86 Convert",
		description:
			"Convert MOV, MKV, AVI, WebM and MPEG to MP4, WebM or GIF, or pull out the audio as MP3. Runs in your browser up to 500 MB, with no upload or watermark.",
		heading: "Get an MP4 that plays.",
		lead: "Convert MOV, MKV, AVI, WebM and MPEG to MP4, WebM or GIF, or keep only the sound. The video stays on your computer and comes back without a watermark.",
		feed: {
			in: [
				["MOV", "video"],
				["MKV", "video"],
				["AVI", "video"],
			],
			out: ["MP4", "GIF", "MP3"],
		},
		sections: [
			{
				heading: "What each choice gives you",
				blocks: [
					{
						kind: "facts",
						rows: [
							[
								"MP4",
								"H.264 video with AAC sound. Plays on phones, TVs and computers.",
							],
							[
								"WebM",
								"VP9 video with Opus sound, for websites. The slowest to make.",
							],
							[
								"GIF",
								"12 frames a second, up to 960 pixels wide, with no sound. Keep clips short.",
							],
							[
								"MP3, M4A, WAV, OGG or Opus",
								"The soundtrack on its own. Much faster, because the picture is skipped.",
							],
						],
					},
				],
			},
			{
				heading: "How long will it take?",
				blocks: [
					text(
						"I timed a 10-second 1080p MOV on an M3 Pro MacBook, several times over. A busy computer took longer.",
					),
					{
						kind: "facts",
						rows: [
							["To MP4", "6 to 11 seconds"],
							["To GIF", "About 4 seconds"],
							["To MP3", "Under a second"],
						],
					},
					text(
						"Files can be up to 500 MB, and a conversion stops after 10 minutes. For a film or a long 4K clip, a desktop app such as HandBrake is the better tool.",
					),
				],
			},
		],
		updated: "2026-12-27",
	},
	{
		slug: "audio-converter",
		name: "Audio",
		title: "Convert WAV, FLAC, M4A and OGG to MP3 | Lab86 Convert",
		description:
			"Convert WAV, FLAC, M4A, AAC, OGG and Opus to MP3 in your browser, or make WAV, FLAC, M4A, OGG and Opus files. Convert a whole batch. No upload.",
		heading: "Turn that recording into an MP3.",
		lead: "Convert WAV, FLAC, M4A, AAC, OGG and Opus to MP3, or choose WAV, FLAC, M4A, OGG or Opus instead. A three-minute WAV took about a second on my laptop, and it never left it.",
		feed: {
			in: [
				["WAV", "audio"],
				["FLAC", "audio"],
				["M4A", "audio"],
			],
			out: ["MP3", "OGG", "WAV"],
		},
		sections: [
			{
				heading: "Which format should I pick?",
				blocks: [
					{
						kind: "facts",
						rows: [
							[
								"MP3",
								"Plays on everything. Saved at 240 kbps unless you move the quality slider.",
							],
							[
								"M4A",
								"AAC sound, as used by Apple Music and iPhones. Same 240 kbps.",
							],
							[
								"OGG and Opus",
								"Small files for games, websites and chat apps.",
							],
							["WAV", "Uncompressed 16-bit sound for editing. Large files."],
							["FLAC", "Loses nothing and takes less space than WAV."],
						],
					},
				],
			},
			{
				heading: "Before you convert",
				blocks: [
					text(
						"Going from MP3 to WAV or FLAC doesn’t improve the sound. The detail MP3 threw away is gone, and the file only gets bigger.",
					),
					text(
						"Cover art isn’t kept. Files can be up to 500 MB each. To take the sound from a video, drop the video in and choose MP3.",
					),
				],
			},
		],
		updated: "2026-12-27",
	},
	{
		slug: "document-converter",
		name: "Documents",
		title: "Convert Word to Markdown and PDF to text | Lab86 Convert",
		description:
			"Turn DOCX into Markdown, HTML or plain text, pull the text out of a PDF, and convert Markdown to HTML and back. Private: your documents aren’t uploaded.",
		heading: "Get the words out of Word and PDF.",
		lead: "Turn DOCX into Markdown, HTML or plain text, pull the text out of a PDF, and switch between Markdown, HTML and TXT. Your documents aren’t uploaded.",
		feed: {
			in: [
				["DOCX", "text"],
				["PDF", "text"],
			],
			out: ["MD", "HTML", "TXT"],
		},
		sections: [
			{
				heading: "What survives the trip",
				blocks: [
					{
						kind: "facts",
						rows: [
							[
								"Word to Markdown or HTML",
								"Headings, lists, links, bold, italics and pictures. Fonts, colours and page layout are dropped.",
							],
							[
								"Word tables",
								"Choose HTML to keep them. In Markdown, each cell becomes its own line.",
							],
							[
								"PDF to text",
								"The words from every page, with `---` between pages. Columns, tables and line breaks aren’t kept.",
							],
							[
								"Scanned PDFs",
								"These are pictures of text, so there’s nothing to pull out. You need an OCR app.",
							],
						],
					},
				],
			},
			{
				heading: "What it can’t make",
				blocks: [
					text(
						"It doesn’t write Word files, and it can’t turn a document into a PDF. For that, open the file and use Print, then Save as PDF. It can turn pictures into PDFs.",
					),
				],
			},
		],
		updated: "2026-12-27",
	},
	{
		slug: "data-converter",
		name: "Data",
		title: "Convert CSV, JSON, YAML and XML privately | Lab86 Convert",
		description:
			"Convert CSV to JSON, JSON to YAML, XML to CSV and every other pairing in your browser. Safe for private data, because the file is never uploaded.",
		heading: "Move data between CSV, JSON, YAML and XML.",
		lead: "Drop in a file and choose any of the other three formats. Customer lists and config files stay on your computer, because nothing is uploaded.",
		feed: {
			in: [
				["CSV", "data"],
				["XML", "data"],
			],
			out: ["JSON", "YAML", "XML"],
		},
		sections: [
			{
				heading: "What the result looks like",
				blocks: [
					{
						kind: "example",
						from: { label: "CSV", code: "name,count\npears,3\napples,5" },
						to: {
							label: "JSON",
							code: '[\n  {\n    "name": "pears",\n    "count": 3\n  },\n  {\n    "name": "apples",\n    "count": 5\n  }\n]',
						},
					},
					text(
						"The first row of a CSV becomes the names. Numbers and true or false become real values instead of text.",
					),
				],
			},
			{
				heading: "Check these before you rely on it",
				blocks: [
					{
						kind: "facts",
						rows: [
							[
								"Codes that start with zero",
								"Reading a CSV turns `01234` into the number 1234. Check ZIP codes, phone numbers and IDs.",
							],
							[
								"Making a CSV",
								"You need a list of similar records. Flatten nested objects first, because a CSV cell can’t hold them.",
							],
							[
								"Reading XML",
								"Attributes are kept, with `@_` in front of their names.",
							],
							[
								"Making XML",
								"Everything goes inside a `<root>` element, and each record in a list becomes an `<item>`.",
							],
							["YAML comments", "Not kept."],
						],
					},
				],
			},
		],
		updated: "2026-12-27",
	},
];

export const allPages: readonly SitePage[] = [homePage, ...toolPages];

export function findToolPage(slug: string): SitePage | undefined {
	return toolPages.find((page) => page.slug === slug);
}

export function pageUrl(page: SitePage): string {
	return `${SITE_URL}/${page.slug}`;
}

export function pageImage(page: SitePage): string {
	return `${SITE_URL}/og/${page.slug || "home"}.png`;
}
