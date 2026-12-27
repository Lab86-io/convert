import { createFileRoute, notFound } from "@tanstack/react-router";
import { ConverterPage } from "../components/ConverterPage";
import { NotFound } from "../components/NotFound";
import { findToolPage } from "../lib/pages";
import { notFoundHead, pageHead } from "../lib/seo";

export const Route = createFileRoute("/$tool")({
	loader: ({ params }) => {
		const page = findToolPage(params.tool);
		if (!page) throw notFound();
		return page;
	},
	head: ({ loaderData }) => (loaderData ? pageHead(loaderData) : notFoundHead),
	component: ToolRoute,
	notFoundComponent: NotFound,
});

function ToolRoute() {
	return <ConverterPage page={Route.useLoaderData()} />;
}
