import { Plus } from "lucide-react";
import { useId, useRef, useState } from "react";
import { universalAcceptAttribute } from "../lib/formats";
import { homePage, type SitePage } from "../lib/pages";
import { Sheet } from "./Sheet";

interface DropzoneProps {
	onFiles: (files: Iterable<File>) => void;
	variant: "hero" | "compact";
	feed?: SitePage["feed"];
}

export function Dropzone({
	onFiles,
	variant,
	feed = homePage.feed,
}: DropzoneProps) {
	const inputId = useId();
	const [dragActive, setDragActive] = useState(false);
	const dragDepth = useRef(0);

	function handleDrop(event: React.DragEvent) {
		event.preventDefault();
		dragDepth.current = 0;
		setDragActive(false);
		if (event.dataTransfer.files.length > 0) onFiles(event.dataTransfer.files);
	}

	function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
		if (event.target.files?.length) onFiles(event.target.files);
		event.target.value = "";
	}

	return (
		<label
			htmlFor={inputId}
			className={
				variant === "hero"
					? "machine"
					: "button button-line has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-link"
			}
			onDragEnter={(event) => {
				event.preventDefault();
				dragDepth.current += 1;
				setDragActive(true);
			}}
			onDragOver={(event) => event.preventDefault()}
			onDragLeave={(event) => {
				event.preventDefault();
				dragDepth.current = Math.max(0, dragDepth.current - 1);
				if (dragDepth.current === 0) setDragActive(false);
			}}
			onDrop={handleDrop}
			data-drag-active={dragActive || undefined}
		>
			<input
				id={inputId}
				type="file"
				multiple
				accept={universalAcceptAttribute()}
				onChange={handleChange}
				className="sr-only"
				aria-label={variant === "hero" ? "Choose files" : "Add more files"}
			/>
			{variant === "hero" ? (
				<>
					<span className="machine-in" aria-hidden="true">
						{feed.in.map(([label, color]) => (
							<Sheet key={label} label={label} color={color} />
						))}
					</span>
					<Crank />
					<span className="machine-body block">
						<span className="machine-slot" aria-hidden="true" />
						<span className="machine-panel">
							<span className="text-2xl font-bold sm:text-3xl">
								{dragActive ? "Let go to add them" : "Drop your files here"}
							</span>
							<span className="mb-3 text-ink-soft">
								One file or a whole batch. They stay on this device.
							</span>
							<span className="button button-solid text-lg">Choose files</span>
						</span>
					</span>
					<span className="machine-out" aria-hidden="true">
						{feed.out.map((label) => (
							<Sheet key={label} label={label} />
						))}
					</span>
				</>
			) : (
				<>
					<Plus className="size-4" aria-hidden="true" />
					{dragActive ? "Let go to add" : "Add more files"}
				</>
			)}
		</label>
	);
}

function Crank() {
	return (
		<svg
			className="machine-crank"
			viewBox="0 0 88 128"
			aria-hidden="true"
			focusable="false"
		>
			<path
				d="M26 64h30V26"
				fill="none"
				stroke="#2b0b10"
				strokeWidth="13"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<rect x="42" y="4" width="28" height="42" rx="11" fill="#ffd447" />
			<rect x="60" y="4" width="10" height="42" rx="5" fill="#e0ae1c" />
		</svg>
	);
}
