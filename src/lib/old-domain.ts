import { SITE_URL } from "./pages";

/**
 * This app started as a HEIC converter on heic.lab86.io, which still serves it.
 * Returns where to send a request for that domain, or null for any other host.
 */
export function oldDomainRedirect(request: Request): string | null {
	const host = request.headers.get("host")?.toLowerCase().split(":")[0];
	if (host !== "heic.lab86.io") return null;
	const { pathname, search } = new URL(request.url);
	return SITE_URL + (pathname === "/" ? "/heic-to-jpg" : pathname) + search;
}
