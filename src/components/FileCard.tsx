import { Download, RotateCcw, X } from "lucide-react";
import { formatBytes, formatLabel, getCompatibleTargets } from "../lib/formats";
import type { QueueItem } from "../lib/use-conversion-queue";
import { Sheet, sheetColor } from "./Sheet";

interface FileCardProps {
	item: QueueItem;
	onRemove: (id: string) => void;
	onRetry: (id: string) => void;
	onTargetChange: (id: string, targetId: string) => void;
}

function formatDuration(milliseconds: number): string {
	const totalSeconds = Math.max(1, Math.round(milliseconds / 1_000));
	const hours = Math.floor(totalSeconds / 3_600);
	const minutes = Math.floor((totalSeconds % 3_600) / 60);
	const seconds = totalSeconds % 60;
	return hours > 0
		? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
		: `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function zoomDetails(item: QueueItem): string | null {
	const summary = item.zoom?.summary;
	if (!summary) return null;
	const cameras = summary.videoTracks.filter(
		(track) => track.kind === "camera",
	).length;
	const screens = summary.videoTracks.filter(
		(track) => track.kind === "screen",
	).length;
	const tracks = [
		cameras ? `${cameras} ${cameras === 1 ? "camera" : "cameras"}` : "",
		screens ? `${screens} ${screens === 1 ? "screen" : "screens"}` : "",
	]
		.filter(Boolean)
		.join(" + ");
	const resolution = summary.videoTracks.find(
		(track) => track.width > 0 && track.height > 0,
	);
	const details = [
		tracks || "Audio only",
		resolution ? `${resolution.width}×${resolution.height}` : "",
		summary.audio
			? summary.audio.encoding === "pcm-s16le"
				? `${Math.round(summary.audio.sampleRate / 1_000)} kHz ${summary.audio.channels === 2 ? "stereo" : "mono"} audio`
				: item.target.id === "mp4"
					? "unsupported audio · MP4 will be silent"
					: "unsupported audio format"
			: "",
		summary.durationMs > 0 ? formatDuration(summary.durationMs) : "",
		item.zoom?.companionName ? "control file paired" : "",
	].filter(Boolean);
	return details.join(" · ");
}

export function FileCard({
	item,
	onRemove,
	onRetry,
	onTargetChange,
}: FileCardProps) {
	const isDone = item.status === "done";
	const isError = item.status === "error";
	const isAnalyzing = item.status === "analyzing";
	const locked =
		isAnalyzing || item.status === "queued" || item.status === "converting";
	const targets = getCompatibleTargets(item.source.id);
	const recoveryDetails = zoomDetails(item);

	const status = isError
		? "Failed"
		: isAnalyzing
			? "Checking"
			: isDone && item.blob
				? formatBytes(item.blob.size)
				: item.status === "converting"
					? `${Math.round(item.progress * 100)}%`
					: item.status === "queued"
						? "Waiting"
						: formatBytes(item.file.size);
	const detail = isError
		? item.error
		: isAnalyzing
			? "Finding the cameras, screens and sound…"
			: (recoveryDetails ?? item.path.note);

	return (
		<li
			className="relative px-4 py-4 sm:px-5"
			role={isError ? "alert" : undefined}
		>
			{item.status === "converting" && (
				<div
					className="absolute inset-x-0 bottom-0 h-1.5 bg-line"
					aria-hidden="true"
				>
					<div
						className="h-full bg-link transition-[width]"
						style={{ width: `${Math.max(3, item.progress * 100)}%` }}
					/>
				</div>
			)}
			<div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 md:flex">
				<Sheet
					tag
					label={formatLabel(item.source.id)}
					color={sheetColor(item.source.category)}
				/>

				<div className="min-w-0 md:flex-1">
					<p className="truncate font-bold" title={item.file.name}>
						{item.file.name}
					</p>
					{detail && (
						<p
							className={`text-[0.95rem] leading-snug ${isError ? "text-danger" : "text-ink-soft"}`}
						>
							{detail}
						</p>
					)}
				</div>

				<button
					type="button"
					onClick={() => onRemove(item.id)}
					className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full hover:bg-wash md:order-last"
				>
					<X className="size-5" aria-hidden="true" />
					<span className="sr-only">Remove {item.file.name}</span>
				</button>

				<div className="col-span-3 flex flex-wrap items-center gap-3 md:gap-4">
					<label className="flex items-center gap-2">
						<span className="text-ink-soft">to</span>
						<select
							value={item.target.id}
							disabled={locked}
							onChange={(event) => onTargetChange(item.id, event.target.value)}
							aria-label={`Output format for ${item.file.name}`}
							className="h-11 cursor-pointer rounded-lg border-2 border-ink bg-paper px-2 font-bold disabled:opacity-60"
						>
							{targets.map((target) => (
								<option key={target.id} value={target.id}>
									{formatLabel(target.id)}
								</option>
							))}
						</select>
					</label>

					<p
						className={`md:w-20 md:text-right ${isError ? "font-bold text-danger" : isDone ? "font-bold text-ok" : "text-ink-soft"}`}
					>
						{status}
					</p>

					{isDone && item.url ? (
						<a
							href={item.url}
							download={item.outputName}
							className="button button-solid max-md:ml-auto"
						>
							<Download className="size-4" aria-hidden="true" />
							Download
						</a>
					) : isError && item.errorCode !== "CONTROL_FILE" ? (
						<button
							type="button"
							onClick={() => onRetry(item.id)}
							className="button button-line max-md:ml-auto"
						>
							<RotateCcw className="size-4" aria-hidden="true" />
							{item.errorStage === "analysis" ? "Check again" : "Retry"}
						</button>
					) : null}
				</div>
			</div>
		</li>
	);
}
