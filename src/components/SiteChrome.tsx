import { Link } from "@tanstack/react-router";
import { SITE_NAME, toolPages } from "../lib/pages";
import { Wordmark } from "./Wordmark";

export function SiteHeader() {
	return (
		<header className="bg-coral">
			<div className="wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
				<Link to="/" aria-label={`${SITE_NAME} home`}>
					<Wordmark />
				</Link>
				<nav
					aria-label="Converters"
					className="nav-scroll -mx-2 flex max-w-full overflow-x-auto [scrollbar-width:none]"
				>
					{toolPages.map((page) => (
						<Link
							key={page.slug}
							to="/$tool"
							params={{ tool: page.slug }}
							className="shrink-0 px-2 py-2.5 underline-offset-4 hover:underline"
							activeProps={{ className: "font-bold underline decoration-2" }}
						>
							{page.name}
						</Link>
					))}
				</nav>
			</div>
		</header>
	);
}

export function SiteFooter() {
	return (
		<footer className="bg-ink text-wash">
			<div className="wrap grid gap-8 py-10 sm:grid-cols-[1.3fr_2fr] sm:py-14">
				<div>
					<p className="text-xl font-bold">{SITE_NAME}</p>
					<p className="mt-1 max-w-[34ch]">
						Free, with no account and no uploads. Made by Jakob Langtry at{" "}
						<a
							className="underline underline-offset-4"
							href="https://lab86.io/"
						>
							Lab86
						</a>
						.
					</p>
				</div>
				<nav
					aria-label="All pages"
					className="grid grid-cols-2 gap-x-6 lg:grid-cols-3"
				>
					{toolPages.map((page) => (
						<Link
							key={page.slug}
							to="/$tool"
							params={{ tool: page.slug }}
							className="py-1.5 underline-offset-4 hover:underline"
						>
							{page.name}
						</Link>
					))}
					<a
						className="py-1.5 underline-offset-4 hover:underline"
						href="https://music.lab86.io/"
					>
						Lab86 Music
					</a>
					<a
						className="py-1.5 underline-offset-4 hover:underline"
						href="https://github.com/Lab86-io/convert"
					>
						Source code
					</a>
				</nav>
			</div>
		</footer>
	);
}
