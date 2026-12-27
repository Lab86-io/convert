import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import { formatLabel, formatsById, getCompatibleTargets } from "../lib/formats";
import type { Block, SitePage } from "../lib/pages";
import { useQueue } from "../lib/queue-context";
import { Dropzone } from "./Dropzone";
import { Sheet, sheetColor } from "./Sheet";
import { SiteFooter, SiteHeader } from "./SiteChrome";
import { RejectedFiles, usePageDrop, Workspace } from "./Workspace";

export function ConverterPage({ page }: { page: SitePage }) {
	const { items, addFiles } = useQueue();
	const isHome = page.slug === "";
	usePageDrop();

	return (
		<>
			<SiteHeader />
			<main>
				<div className="overflow-x-clip bg-coral">
					<div className="wrap pt-4 pb-10 sm:pt-8 lg:pb-14">
						{items.length === 0 ? (
							<div className="grid items-center gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
								<div>
									<h1 className="hero-title">{page.heading}</h1>
									<p className="prose-code mt-5 max-w-[46ch] text-lg sm:text-xl">
										<Copy text={page.lead} />
									</p>
								</div>
								<div>
									<RejectedFiles />
									<Dropzone
										onFiles={addFiles}
										variant="hero"
										feed={page.feed}
									/>
								</div>
							</div>
						) : (
							<>
								<h1 className="section-title mb-5">Your files</h1>
								<RejectedFiles />
								<Workspace />
							</>
						)}
					</div>
				</div>

				{isHome && <FormatGuide />}
				{isHome && <ZoomBand />}
				<div className="wrap gap-x-16 pt-14 pb-4 sm:pt-20 sm:pb-8 lg:columns-2">
					{page.sections.map((section) => (
						<section key={section.heading} className="mb-12 break-inside-avoid">
							<h2 className="section-title mb-4">{section.heading}</h2>
							<div className="prose-code grid gap-4">
								{section.blocks.map((block) => (
									<BlockView key={blockKey(block)} block={block} />
								))}
							</div>
						</section>
					))}
				</div>
			</main>
			<SiteFooter />
		</>
	);
}

/** Turns `backticks` in page copy into <code>. */
function Copy({ text }: { text: string }) {
	return text.split("`").map((part, index) => {
		const key = `${index}-${part}`;
		return index % 2 ? (
			<code key={key}>{part}</code>
		) : (
			<Fragment key={key}>{part}</Fragment>
		);
	});
}

function blockKey(block: Block): string {
	switch (block.kind) {
		case "text":
			return block.text;
		case "steps":
			return block.items[0];
		case "facts":
			return block.rows[0][0];
		case "example":
			return block.from.code;
	}
}

function BlockView({ block }: { block: Block }) {
	switch (block.kind) {
		case "text":
			return (
				<p className="max-w-[62ch]">
					<Copy text={block.text} />
				</p>
			);
		case "steps":
			return (
				<ol className="max-w-[62ch] list-decimal space-y-3 pl-6 marker:font-bold">
					{block.items.map((item) => (
						<li key={item} className="pl-1">
							<Copy text={item} />
						</li>
					))}
				</ol>
			);
		case "facts":
			return (
				<dl className="border-t-2 border-ink">
					{block.rows.map(([term, detail]) => (
						<div
							key={term}
							className="grid gap-x-6 border-b border-line py-3 sm:grid-cols-[11rem_minmax(0,1fr)]"
						>
							<dt className="font-bold">
								<Copy text={term} />
							</dt>
							<dd className="text-ink-soft">
								<Copy text={detail} />
							</dd>
						</div>
					))}
				</dl>
			);
		case "example":
			return (
				<div className="grid items-start gap-3 sm:grid-cols-2">
					{[block.from, block.to].map((side) => (
						<figure key={side.label} className="min-w-0 bg-wash p-4">
							<figcaption className="mb-2 font-bold">{side.label}</figcaption>
							<pre className="overflow-x-auto text-[0.9rem]">
								<code>{side.code}</code>
							</pre>
						</figure>
					))}
				</div>
			);
	}
}

/** Grouped so that every input in a row can become every output beside it. */
const guide: ReadonlyArray<{
	name: string;
	inputs: readonly string[];
	links: ReadonlyArray<{ tool: string; label: string }>;
}> = [
	{
		name: "Pictures",
		inputs: ["heic", "jpeg", "png", "webp", "avif", "gif", "bmp"],
		links: [
			{ tool: "heic-to-jpg", label: "iPhone photos" },
			{ tool: "image-converter", label: "All images" },
		],
	},
	{
		name: "Video",
		inputs: ["mov", "mp4", "webm", "mkv", "avi", "mpeg"],
		links: [{ tool: "video-converter", label: "Video converter" }],
	},
	{
		name: "Audio",
		inputs: ["mp3", "wav", "flac", "aac", "m4a", "ogg", "opus"],
		links: [{ tool: "audio-converter", label: "Audio converter" }],
	},
	{
		name: "Word",
		inputs: ["docx"],
		links: [{ tool: "document-converter", label: "Word to Markdown" }],
	},
	{
		name: "PDF",
		inputs: ["pdf"],
		links: [{ tool: "document-converter", label: "PDF to text" }],
	},
	{
		name: "Text",
		inputs: ["md", "html", "txt"],
		links: [{ tool: "document-converter", label: "Text converter" }],
	},
	{
		name: "Data",
		inputs: ["csv", "json", "yaml", "xml"],
		links: [{ tool: "data-converter", label: "Data converter" }],
	},
];

const outputOrder = [
	...["jpeg", "png", "webp", "pdf", "mp4", "webm", "gif", "mp3", "m4a"],
	...["wav", "flac", "ogg", "opus", "md", "html", "txt"],
	...["csv", "json", "yaml", "xml"],
];

function FormatGuide() {
	return (
		<section className="wrap pt-14 sm:pt-20">
			<h2 className="section-title mb-6">What it converts</h2>
			<ul className="border-t-2 border-ink">
				{guide.map(({ name, inputs, links }) => {
					const targetIds = new Set(
						inputs.flatMap((id) =>
							getCompatibleTargets(id).map((target) => target.id),
						),
					);
					const outputs = outputOrder.filter((id) => targetIds.has(id));
					return (
						<li
							key={name}
							className="grid items-center gap-x-8 gap-y-3 border-b border-line py-5 lg:grid-cols-[6rem_minmax(0,1.5fr)_minmax(0,1fr)_10rem]"
						>
							<h3 className="text-xl font-bold">{name}</h3>
							<p className="flex flex-wrap gap-2">
								{inputs.map((id) => (
									<Sheet
										key={id}
										tag
										label={formatLabel(id)}
										color={sheetColor(
											formatsById.get(id)?.category ?? "document",
										)}
									/>
								))}
							</p>
							<p>
								<span className="text-ink-soft">to </span>
								{outputs.map(formatLabel).join(", ")}
							</p>
							<p className="flex flex-wrap gap-x-5 gap-y-1 lg:flex-col">
								{links.map((link) => (
									<Link
										key={link.label}
										to="/$tool"
										params={{ tool: link.tool }}
										className="text-link py-1"
									>
										{link.label}
									</Link>
								))}
							</p>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

function ZoomBand() {
	return (
		<section className="mt-14 bg-sheet-video sm:mt-20">
			<div className="wrap grid items-center gap-x-14 gap-y-8 py-12 sm:py-16 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
				<div>
					<h2 className="section-title">
						Stuck with a Zoom recording that won’t convert?
					</h2>
					<p className="prose-code mt-4 mb-6 max-w-[54ch] text-lg">
						If all you have is <code>double_click_to_convert_01.zoom</code>, you
						can still get the video or the audio out of it. You don’t need Zoom,
						or the computer that recorded the meeting.
					</p>
					<Link
						to="/$tool"
						params={{ tool: "zoom-recording-converter" }}
						className="button button-solid"
					>
						Recover a Zoom recording
					</Link>
				</div>
				<ZoomPicture />
			</div>
		</section>
	);
}

/** A .zoom file on one side, a playable gallery recording on the other. */
function ZoomPicture() {
	return (
		<svg
			viewBox="0 0 440 230"
			className="w-full max-w-md justify-self-center"
			aria-hidden="true"
			focusable="false"
		>
			<path d="M10 40h92l34 34v136H10z" fill="#fffdf8" />
			<path d="M102 40v34h34z" fill="#b9a5a0" />
			<text x="26" y="190" fontSize="25" fontWeight="700" fill="#2b0b10">
				.zoom
			</text>
			<path
				d="M150 125h30m-11-12 12 12-12 12"
				fill="none"
				stroke="#2b0b10"
				strokeWidth="7"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<rect x="198" y="24" width="232" height="190" rx="16" fill="#2b0b10" />
			{[
				[212, 38, "#ffb3cf", "#a8325f"],
				[318, 38, "#ffd447", "#8a5a00"],
				[212, 112, "#8fdfbf", "#14613b"],
				[318, 112, "#ff7d5e", "#4a1620"],
			].map(([x, y, ground, person]) => (
				<g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
					<rect width="98" height="66" rx="7" fill={ground as string} />
					<circle cx="49" cy="28" r="13" fill={person as string} />
					<path d="M23 66c0-30 52-30 52 0z" fill={person as string} />
				</g>
			))}
			<path d="M214 189v14l12-7z" fill="#fffdf8" />
			<rect x="236" y="193" width="180" height="6" rx="3" fill="#6b4a4c" />
			<rect x="236" y="193" width="74" height="6" rx="3" fill="#ff7d5e" />
		</svg>
	);
}
