import { useCallback, useEffect, useRef, useState } from "react";
import { clampQuality, convertFile } from "./convert";
import {
	inspectZoomRecording,
	type ZoomRecordingSummary,
	ZoomRecoveryError,
} from "./engines/zoom";
import {
	type ConversionPath,
	detectFormat,
	type FormatDefinition,
	formatsById,
	getConversionPath,
	getRecommendedTarget,
	outputFileName,
} from "./formats";

export type ItemStatus =
	| "analyzing"
	| "ready"
	| "queued"
	| "converting"
	| "done"
	| "error";

export interface QueueItem {
	id: string;
	file: File;
	source: FormatDefinition;
	target: FormatDefinition;
	path: ConversionPath;
	outputName: string;
	status: ItemStatus;
	progress: number;
	quality?: number;
	blob?: Blob;
	url?: string;
	error?: string;
	errorStage?: "analysis" | "conversion";
	errorCode?: string;
	zoom?: {
		companionName?: string;
		summary?: ZoomRecordingSummary;
	};
}

function makeId(): string {
	if (typeof crypto !== "undefined" && "randomUUID" in crypto)
		return crypto.randomUUID();
	return `item-${Math.random().toString(36).slice(2)}`;
}

function release(item: QueueItem): void {
	if (item.url) URL.revokeObjectURL(item.url);
}

function zoomPairIdentity(
	fileName: string,
): { key: string; part: "01" | "02" } | null {
	const match = /^(.*)_0?([12])\.zoom$/i.exec(fileName);
	if (!match) return null;
	return {
		key: match[1].toLowerCase(),
		part: match[2] === "1" ? "01" : "02",
	};
}

function collapseZoomPairs(items: QueueItem[]): QueueItem[] {
	const groups = new Map<
		string,
		Partial<Record<"01" | "02", { index: number; item: QueueItem }>>
	>();

	for (let index = 0; index < items.length; index += 1) {
		const item = items[index];
		if (item.source.id !== "zoom") continue;
		const identity = zoomPairIdentity(item.file.name);
		if (!identity) continue;
		const group = groups.get(identity.key) ?? {};
		if (!group[identity.part]) group[identity.part] = { index, item };
		groups.set(identity.key, group);
	}

	const replacements = new Map<number, QueueItem>();
	const removed = new Set<number>();
	for (const group of groups.values()) {
		const one = group["01"];
		const two = group["02"];
		if (!one || !two) continue;

		const media = two.item.file.size > one.item.file.size ? two : one;
		const companion = media === one ? two : one;
		const destination = Math.min(one.index, two.index);
		release(companion.item);
		replacements.set(destination, {
			...media.item,
			zoom: {
				...media.item.zoom,
				companionName: companion.item.file.name,
			},
		});
		removed.add(one.index);
		removed.add(two.index);
	}

	return items.flatMap((item, index) => {
		const replacement = replacements.get(index);
		if (replacement) return [replacement];
		return removed.has(index) ? [] : [item];
	});
}

export function useConversionQueue() {
	const [items, setItems] = useState<QueueItem[]>([]);
	const [rejectedNames, setRejectedNames] = useState<string[]>([]);
	const [quality, setQuality] = useState(90);
	const qualityRef = useRef(quality);
	qualityRef.current = quality;
	const busyRef = useRef(false);
	const analysisBusyRef = useRef(false);

	useEffect(() => {
		if (analysisBusyRef.current || busyRef.current) return;
		const next = items.find((item) => item.status === "analyzing");
		if (!next) return;

		analysisBusyRef.current = true;
		inspectZoomRecording(next.file)
			.then((summary) => {
				analysisBusyRef.current = false;
				setItems((previous) =>
					previous.map((item) =>
						item.id === next.id && item.status === "analyzing"
							? {
									...item,
									status: "ready",
									zoom: { ...item.zoom, summary },
									error: undefined,
									errorStage: undefined,
									errorCode: undefined,
								}
							: item,
					),
				);
			})
			.catch((error: unknown) => {
				analysisBusyRef.current = false;
				const message =
					error instanceof Error && error.message
						? error.message
						: "This Zoom recording could not be inspected.";
				setItems((previous) =>
					previous.map((item) =>
						item.id === next.id && item.status === "analyzing"
							? {
									...item,
									status: "error",
									error: message,
									errorStage: "analysis",
									errorCode:
										error instanceof ZoomRecoveryError ? error.code : undefined,
								}
							: item,
					),
				);
			});
	}, [items]);

	useEffect(() => {
		if (busyRef.current || analysisBusyRef.current) return;
		const next = items.find((item) => item.status === "queued");
		if (!next) return;

		busyRef.current = true;
		const usedQuality = clampQuality(qualityRef.current);
		setItems((previous) =>
			previous.map((item) =>
				item.id === next.id
					? { ...item, status: "converting", progress: 0.01 }
					: item,
			),
		);

		convertFile(next.file, next.source, next.target, next.path, {
			quality: usedQuality,
			onProgress: (progress) => {
				setItems((previous) =>
					previous.map((item) =>
						item.id === next.id && item.status === "converting"
							? { ...item, progress }
							: item,
					),
				);
			},
		})
			.then((blob) => {
				const url = URL.createObjectURL(blob);
				busyRef.current = false;
				setItems((previous) => {
					if (!previous.some((item) => item.id === next.id)) {
						URL.revokeObjectURL(url);
						return [...previous];
					}
					return previous.map((item) =>
						item.id === next.id
							? {
									...item,
									status: "done",
									progress: 1,
									blob,
									url,
									quality: usedQuality,
									error: undefined,
									errorStage: undefined,
									errorCode: undefined,
								}
							: item,
					);
				});
			})
			.catch((error: unknown) => {
				busyRef.current = false;
				const message =
					error instanceof Error && error.message
						? error.message
						: typeof error === "string" && error
							? error
							: "This conversion could not be completed.";
				setItems((previous) =>
					previous.map((item) =>
						item.id === next.id
							? {
									...item,
									status: "error",
									progress: 0,
									error: message,
									errorStage: "conversion",
									errorCode:
										error instanceof ZoomRecoveryError ? error.code : undefined,
								}
							: item,
					),
				);
			});
	}, [items]);

	const addFiles = useCallback((files: Iterable<File>) => {
		const incoming = [...files];
		const accepted: QueueItem[] = [];
		const rejected: string[] = [];
		for (const file of incoming) {
			const source = detectFormat(file);
			if (!source) {
				rejected.push(file.name);
				continue;
			}
			const target = getRecommendedTarget(source.id);
			const path = getConversionPath(source.id, target.id);
			if (!path) {
				rejected.push(file.name);
				continue;
			}
			accepted.push({
				id: makeId(),
				file,
				source,
				target,
				path,
				outputName: outputFileName(file.name, source, target),
				status: source.id === "zoom" ? "analyzing" : "ready",
				progress: 0,
				zoom: source.id === "zoom" ? {} : undefined,
			});
		}
		setRejectedNames(rejected);
		if (accepted.length > 0)
			setItems((previous) => collapseZoomPairs([...previous, ...accepted]));
	}, []);

	const changeTarget = useCallback((id: string, targetId: string) => {
		setItems((previous) =>
			previous.map((item) => {
				if (item.id !== id || item.status === "converting") return item;
				const target = formatsById.get(targetId);
				const path = target
					? getConversionPath(item.source.id, target.id)
					: null;
				if (!target || !path) return item;
				release(item);
				return {
					...item,
					target,
					path,
					outputName: outputFileName(item.file.name, item.source, target),
					status: "ready",
					progress: 0,
					blob: undefined,
					url: undefined,
					quality: undefined,
					error: undefined,
					errorStage: undefined,
					errorCode: undefined,
				};
			}),
		);
	}, []);

	const startAll = useCallback(() => {
		setItems((previous) =>
			previous.map((item) =>
				item.status === "ready" || item.status === "error"
					? item.errorCode === "CONTROL_FILE"
						? item
						: {
								...item,
								status: "queued",
								progress: 0,
								error: undefined,
								errorStage: undefined,
								errorCode: undefined,
							}
					: item,
			),
		);
	}, []);

	const retryItem = useCallback((id: string) => {
		setItems((previous) =>
			previous.map((item) => {
				if (
					item.id !== id ||
					item.status !== "error" ||
					item.errorCode === "CONTROL_FILE"
				)
					return item;
				return {
					...item,
					status: item.errorStage === "analysis" ? "analyzing" : "queued",
					progress: 0,
					error: undefined,
					errorStage: undefined,
					errorCode: undefined,
				};
			}),
		);
	}, []);

	const removeItem = useCallback((id: string) => {
		setItems((previous) => {
			const item = previous.find((candidate) => candidate.id === id);
			if (item) release(item);
			return previous.filter((item) => item.id !== id);
		});
	}, []);

	const clearAll = useCallback(() => {
		setItems((previous) => {
			for (const item of previous) release(item);
			return [];
		});
		setRejectedNames([]);
	}, []);

	const reconvertAll = useCallback(() => {
		setItems((previous) =>
			previous.map((item) => {
				if (item.status !== "done" || item.path.fidelity !== "lossy")
					return item;
				release(item);
				return {
					...item,
					status: "queued",
					progress: 0,
					blob: undefined,
					url: undefined,
					quality: undefined,
				};
			}),
		);
	}, []);

	return {
		items,
		quality,
		setQuality,
		rejectedNames,
		dismissRejected: useCallback(() => setRejectedNames([]), []),
		addFiles,
		changeTarget,
		startAll,
		removeItem,
		clearAll,
		retryItem,
		reconvertAll,
	};
}
