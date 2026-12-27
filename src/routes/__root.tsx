import {
	createRootRoute,
	HeadContent,
	Outlet,
	Scripts,
} from "@tanstack/react-router";
import { NotFound } from "../components/NotFound";
import { SITE_NAME } from "../lib/pages";
import { QueueProvider } from "../lib/queue-context";
import appCss from "../styles.css?url";

// Titles, descriptions and canonicals belong to each page (see lib/seo.ts). A
// canonical here would also be sent with every "not found" response.
export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{ name: "viewport", content: "width=device-width, initial-scale=1" },
			{ title: SITE_NAME },
			{ name: "theme-color", content: "#ff7d5e" },
		],
		links: [
			{
				rel: "preload",
				href: "/fonts/cooper-700.woff2",
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
			},
			{
				rel: "preload",
				href: "/fonts/cooper-400.woff2",
				as: "font",
				type: "font/woff2",
				crossOrigin: "anonymous",
			},
			{ rel: "stylesheet", href: appCss },
			// Google Search does not read SVG favicons, so the raster ones come first.
			{ rel: "icon", href: "/favicon.ico", sizes: "48x48" },
			{
				rel: "icon",
				href: "/icon-192.png",
				type: "image/png",
				sizes: "192x192",
			},
			{ rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
			{ rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
			{ rel: "manifest", href: "/manifest.json" },
		],
	}),
	shellComponent: RootDocument,
	component: () => (
		<QueueProvider>
			<Outlet />
		</QueueProvider>
	),
	notFoundComponent: NotFound,
});

function RootDocument({ children }: { children: React.ReactNode }) {
	return (
		<html lang="en">
			<head>
				<HeadContent />
			</head>
			<body>
				{children}
				<Scripts />
			</body>
		</html>
	);
}
