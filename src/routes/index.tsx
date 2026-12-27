import { createFileRoute } from "@tanstack/react-router";
import { ConverterPage } from "../components/ConverterPage";
import { homePage } from "../lib/pages";
import { pageHead } from "../lib/seo";

export const Route = createFileRoute("/")({
	head: () => pageHead(homePage),
	component: () => <ConverterPage page={homePage} />,
});
