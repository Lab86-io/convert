import { Link } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "./SiteChrome";

export function NotFound() {
	return (
		<div className="flex min-h-dvh flex-col">
			<meta name="robots" content="noindex" />
			<div className="flex-1 bg-coral">
				<SiteHeader />
				<main className="wrap py-16 sm:py-24">
					<h1 className="hero-title">There’s no page here.</h1>
					<p className="mt-4 mb-8 text-xl">
						The converter is on the home page.
					</p>
					<Link to="/" className="button button-solid text-lg">
						Convert a file
					</Link>
				</main>
			</div>
			<SiteFooter />
		</div>
	);
}
