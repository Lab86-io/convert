import { createMiddleware, createStart } from "@tanstack/react-start";
import { oldDomainRedirect } from "./lib/old-domain";

const redirectOldDomain = createMiddleware().server(({ request, next }) => {
	const location = oldDomainRedirect(request);
	if (!location) return next();
	// Browsers keep a 301 for good unless it says how long to hold on to it.
	return new Response(null, {
		status: 301,
		headers: { location, "cache-control": "public, max-age=86400" },
	});
});

export const startInstance = createStart(() => ({
	requestMiddleware: [redirectOldDomain],
}));
