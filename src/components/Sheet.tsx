import type { FormatCategory } from "../lib/formats";
import type { SheetColor } from "../lib/pages";

const colors: Record<SheetColor, string> = {
	image: "var(--color-sheet-image)",
	audio: "var(--color-sheet-audio)",
	video: "var(--color-sheet-video)",
	data: "var(--color-sheet-data)",
	text: "var(--color-sheet-text)",
};

export function sheetColor(category: FormatCategory): SheetColor {
	return category === "document" ? "text" : category;
}

export function Sheet({
	label,
	color,
	tag = false,
}: {
	label: string;
	color?: SheetColor;
	tag?: boolean;
}) {
	return (
		<span
			className={tag ? "sheet sheet-tag shrink-0" : "sheet"}
			style={
				color
					? ({ "--sheet": colors[color] } as React.CSSProperties)
					: undefined
			}
		>
			{label}
		</span>
	);
}
