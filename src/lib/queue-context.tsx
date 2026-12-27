import { createContext, type ReactNode, useContext } from "react";
import { useConversionQueue } from "./use-conversion-queue";

type Queue = ReturnType<typeof useConversionQueue>;

const QueueContext = createContext<Queue | null>(null);

/** Sits above the routes, so opening another page keeps the current batch. */
export function QueueProvider({ children }: { children: ReactNode }) {
	return (
		<QueueContext.Provider value={useConversionQueue()}>
			{children}
		</QueueContext.Provider>
	);
}

export function useQueue(): Queue {
	const queue = useContext(QueueContext);
	if (!queue) throw new Error("useQueue needs a QueueProvider above it.");
	return queue;
}
