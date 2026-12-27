import { Archive, Check, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { zipBlobs } from "../lib/convert";
import {
	formatBytes,
	sizeChangePercent,
	uniqueFileNames,
} from "../lib/formats";
import { useQueue } from "../lib/queue-context";
import { Dropzone } from "./Dropzone";
import { FileCard } from "./FileCard";
import { Spinner } from "./Spinner";

/** Lets a drop anywhere on the page join the batch. */
export function usePageDrop() {
	const { addFiles } = useQueue();
	useEffect(() => {
		function keepFileDropInApp(event: DragEvent) {
			if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
		}
		function addDroppedFiles(event: DragEvent) {
			if (event.defaultPrevented || !event.dataTransfer?.files.length) return;
			event.preventDefault();
			addFiles(event.dataTransfer.files);
		}
		document.addEventListener("dragover", keepFileDropInApp);
		document.addEventListener("drop", addDroppedFiles);
		return () => {
			document.removeEventListener("dragover", keepFileDropInApp);
			document.removeEventListener("drop", addDroppedFiles);
		};
	}, [addFiles]);
}

export function RejectedFiles() {
	const { rejectedNames, dismissRejected } = useQueue();
	if (rejectedNames.length === 0) return null;
	return (
		<div
			role="alert"
			className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-paper py-2 pr-2 pl-4"
		>
			<p className="min-w-0 break-words">
				<span className="font-bold text-danger">Can’t convert: </span>
				{rejectedNames.join(", ")}
			</p>
			<button
				type="button"
				onClick={dismissRejected}
				className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center"
			>
				<X className="size-5" aria-hidden="true" />
				<span className="sr-only">Dismiss</span>
			</button>
		</div>
	);
}

export function Workspace() {
	const {
		items,
		quality,
		setQuality,
		addFiles,
		changeTarget,
		startAll,
		removeItem,
		clearAll,
		retryItem,
		reconvertAll,
	} = useQueue();
	const [zipping, setZipping] = useState(false);
	const doneItems = useMemo(
		() => items.filter((item) => item.status === "done"),
		[items],
	);
	const actionable = items.filter(
		(item) =>
			item.status === "ready" ||
			(item.status === "error" && item.errorCode !== "CONTROL_FILE"),
	);
	const actionableCount = actionable.length;
	const working = items.some(
		(item) =>
			item.status === "analyzing" ||
			item.status === "queued" ||
			item.status === "converting",
	);
	const analyzingZoom = items.some((item) => item.status === "analyzing");
	const errorCount = items.filter((item) => item.status === "error").length;
	const staleCount = doneItems.filter(
		(item) => item.path.fidelity === "lossy" && item.quality !== quality,
	).length;
	const showQuality = items.some((item) => item.path.fidelity === "lossy");
	const recoveringOnly =
		actionableCount > 0 &&
		actionable.every((item) => item.source.id === "zoom");
	const totals = useMemo(() => {
		const input = doneItems.reduce((sum, item) => sum + item.file.size, 0);
		const output = doneItems.reduce(
			(sum, item) => sum + (item.blob?.size ?? 0),
			0,
		);
		return { input, output, percent: sizeChangePercent(input, output) };
	}, [doneItems]);

	function handleClear() {
		if (
			doneItems.length > 0 &&
			!window.confirm("Clear this batch and remove its converted downloads?")
		)
			return;
		clearAll();
	}

	async function handleDownloadAll() {
		if (!doneItems.length || zipping) return;
		setZipping(true);
		try {
			const names = uniqueFileNames(doneItems.map((item) => item.outputName));
			const zip = await zipBlobs(
				doneItems.map((item, index) => ({
					name: names[index],
					blob: item.blob as Blob,
				})),
			);
			const url = URL.createObjectURL(zip);
			const anchor = document.createElement("a");
			anchor.href = url;
			anchor.download = "lab86-converted.zip";
			anchor.click();
			setTimeout(() => URL.revokeObjectURL(url), 10_000);
		} finally {
			setZipping(false);
		}
	}

	return (
		<section
			aria-label="Your files"
			className="overflow-hidden rounded-2xl border-[5px] border-iron bg-paper"
		>
			<div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
				<Dropzone onFiles={addFiles} variant="compact" />
				{showQuality && (
					<label className="flex items-center gap-3 max-sm:order-last max-sm:w-full">
						Quality
						<input
							type="range"
							min="50"
							max="100"
							step="5"
							value={quality}
							onChange={(event) => setQuality(Number(event.target.value))}
							className="w-36 max-sm:flex-1"
						/>
						<output className="w-8 text-right font-bold">{quality}</output>
					</label>
				)}
				<button
					type="button"
					onClick={handleClear}
					className="min-h-11 cursor-pointer px-2 underline underline-offset-4"
				>
					Clear all
				</button>
			</div>

			<ul className="divide-y divide-line">
				{items.map((item) => (
					<FileCard
						key={item.id}
						item={item}
						onRemove={removeItem}
						onRetry={retryItem}
						onTargetChange={changeTarget}
					/>
				))}
			</ul>

			<div className="flex min-h-18 flex-wrap items-center justify-between gap-3 bg-wash px-4 py-3 sm:px-5">
				<output aria-live="polite" aria-atomic="true">
					{working ? (
						<span className="flex items-center gap-2">
							<Spinner className="size-4" />
							{analyzingZoom
								? "Checking the Zoom recording"
								: `${doneItems.length} of ${items.length} done`}
						</span>
					) : doneItems.length > 0 ? (
						<span className="flex items-center gap-2">
							<Check className="size-5 shrink-0 text-ok" aria-hidden="true" />
							<span>
								{doneItems.length} ready. {formatBytes(totals.input)} became{" "}
								{formatBytes(totals.output)}
								{totals.percent && totals.percent < 0
									? `, ${-totals.percent}% smaller`
									: ""}
								.{errorCount ? ` ${errorCount} failed.` : ""}
							</span>
						</span>
					) : (
						"Choose what each file becomes, then convert."
					)}
				</output>
				<div className="flex flex-wrap items-center gap-2">
					{staleCount > 0 && !working && (
						<button
							type="button"
							onClick={reconvertAll}
							className="button button-line"
						>
							Redo at quality {quality}
						</button>
					)}
					{doneItems.length > 1 && !working && (
						<button
							type="button"
							onClick={handleDownloadAll}
							disabled={zipping}
							className="button button-line"
						>
							{zipping ? (
								<Spinner className="size-4" />
							) : (
								<Archive className="size-4" aria-hidden="true" />
							)}
							Download ZIP
						</button>
					)}
					{actionableCount > 0 && !working && (
						<button
							type="button"
							onClick={startAll}
							className="button button-solid"
						>
							{recoveringOnly
								? actionableCount === 1
									? "Recover recording"
									: `Recover ${actionableCount} recordings`
								: `Convert ${actionableCount === items.length ? "all" : actionableCount}`}
						</button>
					)}
				</div>
			</div>
		</section>
	);
}
